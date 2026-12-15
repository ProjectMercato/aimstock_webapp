"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, Mail, ShieldCheck } from "lucide-react";

import {
  ApiResponse,
  PasswordRecoveryResponse,
  VerifyPasswordRecoveryResponse,
  unwrapAuthResponse,
  useRequestPasswordRecovery,
  useResetPassword,
  useVerifyPasswordRecovery,
} from "@/api/auth/api.auth";
import OneTimeCodeField from "@/components/forms/fields/OneTimeCodeField";
import TextField from "@/components/forms/fields/TextField";
import {
  createPasswordResetSchema,
  createRecoveryPhoneSchema,
  createVerificationCodeSchema,
  PasswordResetInput,
  RecoveryPhoneInput,
  VerificationCodeInput,
} from "@/components/schema/auth.schema";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Form } from "@/components/ui/form";
import { useLanguage } from "@/hooks/language.hook";
import { getAuthErrorMessage } from "./authForm.utils";

type RecoveryStep = "request" | "verify" | "reset" | "complete";

const RECOVERY_RESEND_COOLDOWN_SECONDS = 60;

export default function PasswordRecoveryForm() {
  const { t } = useLanguage();
  const [step, setStep] = useState<RecoveryStep>("request");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [recoveryResponse, setRecoveryResponse] =
    useState<PasswordRecoveryResponse | null>(null);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [resendSeconds, setResendSeconds] = useState(0);

  const requestRecovery = useRequestPasswordRecovery();
  const verifyRecovery = useVerifyPasswordRecovery();
  const resetPassword = useResetPassword();

  const requestSchema = useMemo(
    () =>
      createRecoveryPhoneSchema({
        phoneRequired: t("auth.validation.phoneRequired"),
        phoneInvalid: t("auth.validation.phoneInvalid"),
      }),
    [t],
  );
  const codeSchema = useMemo(
    () =>
      createVerificationCodeSchema({
        codeInvalid: t("auth.validation.codeInvalid"),
      }),
    [t],
  );
  const passwordSchema = useMemo(
    () =>
      createPasswordResetSchema({
        passwordRequired: t("auth.validation.passwordRequired"),
        passwordMinLength: t("auth.validation.passwordMinLength"),
        confirmPasswordRequired: t(
          "auth.validation.confirmPasswordRequired",
        ),
        passwordsDoNotMatch: t("auth.validation.passwordsDoNotMatch"),
      }),
    [t],
  );

  const requestForm = useForm<RecoveryPhoneInput>({
    resolver: zodResolver(requestSchema),
    defaultValues: { phoneNumber: "" },
  });
  const codeForm = useForm<VerificationCodeInput>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: "" },
  });
  const passwordForm = useForm<PasswordResetInput>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  useEffect(() => {
    if (resendSeconds <= 0) {
      return;
    }

    const timer = window.setTimeout(
      () => setResendSeconds((seconds) => Math.max(0, seconds - 1)),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  const handleRequestSuccess = (
    response: ApiResponse<PasswordRecoveryResponse>,
    requestedPhone: string,
  ) => {
    const payload = unwrapAuthResponse(response);
    setPhoneNumber(requestedPhone);
    setRecoveryResponse(payload);

    if (payload.deliveryStatus === "unavailable") {
      setResendSeconds(0);
      setStep("request");
      return;
    }

    setResendSeconds(
      payload.retryAfterSeconds ?? RECOVERY_RESEND_COOLDOWN_SECONDS,
    );
    codeForm.reset();
    verifyRecovery.reset();
    setStep("verify");
  };

  const handleRequestCode = (values: RecoveryPhoneInput) => {
    setRecoveryResponse(null);
    requestRecovery.mutate(values, {
      onSuccess: (response) =>
        handleRequestSuccess(response, values.phoneNumber),
    });
  };

  const handleResend = () => {
    if (!phoneNumber || resendSeconds > 0) {
      return;
    }

    requestRecovery.mutate(
      { phoneNumber },
      {
        onSuccess: (response) => handleRequestSuccess(response, phoneNumber),
      },
    );
  };

  const handleVerifyCode = (values: VerificationCodeInput) => {
    if (!phoneNumber) {
      return;
    }

    verifyRecovery.mutate(
      { phoneNumber, code: values.code },
      {
        onSuccess: (response: ApiResponse<VerifyPasswordRecoveryResponse>) => {
          const payload = unwrapAuthResponse(response);
          setResetToken(payload.resetToken);
          codeForm.reset();
          setStep("reset");
        },
      },
    );
  };

  const handleResetPassword = (values: PasswordResetInput) => {
    if (!resetToken) {
      return;
    }

    resetPassword.mutate(
      { resetToken, newPassword: values.newPassword },
      {
        onSuccess: () => {
          setResetToken(null);
          passwordForm.reset();
          setStep("complete");
        },
      },
    );
  };

  const handleChangePhone = () => {
    setStep("request");
    setRecoveryResponse(null);
    setResendSeconds(0);
    requestRecovery.reset();
    codeForm.reset();
    verifyRecovery.reset();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {step === "complete" ? (
            <CheckCircle2 className="h-5 w-5 text-green-600" />
          ) : step === "reset" ? (
            <ShieldCheck className="h-5 w-5" />
          ) : (
            <Mail className="h-5 w-5" />
          )}
          {step === "request"
            ? t("auth.recovery.requestTitle")
            : step === "verify"
              ? t("auth.recovery.verifyTitle")
              : step === "reset"
                ? t("auth.recovery.resetTitle")
                : t("auth.recovery.completeTitle")}
        </CardTitle>
        <CardDescription>
          {step === "request"
            ? t("auth.recovery.requestDescription")
            : step === "verify"
              ? t("auth.recovery.verifyDescription")
              : step === "reset"
                ? t("auth.recovery.resetDescription")
                : t("auth.recovery.completeDescription")}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {step === "request" && (
          <>
            {recoveryResponse?.deliveryStatus === "unavailable" && (
              <div
                className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm"
                role="status"
              >
                <p>{recoveryResponse.message}</p>
                <p className="text-muted-foreground">
                  {recoveryResponse.recoveryHint}
                </p>
              </div>
            )}
            <Form {...requestForm}>
              <form
                onSubmit={requestForm.handleSubmit(handleRequestCode)}
                className="space-y-4"
              >
                <TextField
                  control={requestForm.control}
                  name="phoneNumber"
                  label={t("auth.form.phoneNumber")}
                  placeholder={t("auth.form.phonePlaceholder")}
                  type="tel"
                  disabled={requestRecovery.isPending}
                />
                {Boolean(requestRecovery.error) && (
                  <p className="text-sm text-destructive" role="alert">
                    {getAuthErrorMessage(
                      requestRecovery.error,
                      t("auth.recovery.requestFailed"),
                    )}
                  </p>
                )}
                <Button
                  type="submit"
                  className="h-11 w-full"
                  disabled={requestRecovery.isPending}
                >
                  {requestRecovery.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  {t("auth.recovery.sendCode")}
                </Button>
              </form>
            </Form>
          </>
        )}

        {step === "verify" && recoveryResponse && (
          <>
            <div className="space-y-2 rounded-lg border bg-muted/30 p-4">
              <p className="text-sm">{recoveryResponse.message}</p>
              {recoveryResponse.maskedEmail && (
                <p className="break-all text-sm font-medium">
                  {t("auth.recovery.codeSentTo", {
                    email: recoveryResponse.maskedEmail,
                  })}
                </p>
              )}
              <p className="text-sm text-muted-foreground">
                {recoveryResponse.recoveryHint}
              </p>
            </div>

            <Form {...codeForm}>
              <form
                onSubmit={codeForm.handleSubmit(handleVerifyCode)}
                className="space-y-4"
              >
                <OneTimeCodeField
                  control={codeForm.control}
                  name="code"
                  label={t("auth.verification.codeLabel")}
                  description={t("auth.verification.codeHelp")}
                  disabled={verifyRecovery.isPending}
                />
                {Boolean(verifyRecovery.error) && (
                  <p className="text-sm text-destructive" role="alert">
                    {getAuthErrorMessage(
                      verifyRecovery.error,
                      t("auth.recovery.verifyFailed"),
                    )}
                  </p>
                )}
                <Button
                  type="submit"
                  className="h-11 w-full"
                  disabled={verifyRecovery.isPending}
                >
                  {verifyRecovery.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  {t("auth.recovery.verifyCode")}
                </Button>
              </form>
            </Form>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {resendSeconds > 0 ? (
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  {t("auth.verification.resendAvailableIn", {
                    seconds: resendSeconds,
                  })}
                </p>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResend}
                  disabled={requestRecovery.isPending}
                >
                  {requestRecovery.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  {t("auth.verification.resendCode")}
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                onClick={handleChangePhone}
                disabled={verifyRecovery.isPending || requestRecovery.isPending}
              >
                {t("auth.recovery.changePhone")}
              </Button>
            </div>
            {Boolean(requestRecovery.error) && (
              <p className="text-sm text-destructive" role="alert">
                {getAuthErrorMessage(
                  requestRecovery.error,
                  t("auth.recovery.requestFailed"),
                )}
              </p>
            )}
          </>
        )}

        {step === "reset" && (
          <Form {...passwordForm}>
            <form
              onSubmit={passwordForm.handleSubmit(handleResetPassword)}
              className="space-y-4"
            >
              <TextField
                control={passwordForm.control}
                name="newPassword"
                label={t("auth.recovery.newPassword")}
                placeholder={t("auth.form.passwordPlaceholder")}
                secureTextEntry
                disabled={resetPassword.isPending}
              />
              <TextField
                control={passwordForm.control}
                name="confirmPassword"
                label={t("auth.form.confirmPassword")}
                placeholder={t("auth.form.confirmPasswordPlaceholder")}
                secureTextEntry
                disabled={resetPassword.isPending}
              />
              {Boolean(resetPassword.error) && (
                <p className="text-sm text-destructive" role="alert">
                  {getAuthErrorMessage(
                    resetPassword.error,
                    t("auth.recovery.resetFailed"),
                  )}
                </p>
              )}
              <Button
                type="submit"
                className="h-11 w-full"
                disabled={resetPassword.isPending || !resetToken}
              >
                {resetPassword.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {t("auth.recovery.resetPassword")}
              </Button>
            </form>
          </Form>
        )}

        {step === "complete" && (
          <div className="space-y-3 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
            <p className="text-sm text-muted-foreground">
              {t("auth.recovery.completeDescription")}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
