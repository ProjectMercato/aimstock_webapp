"use client";

import React, { useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, Mail, ShieldCheck } from "lucide-react";

import {
  IEmailVerificationRequestResponse,
  useRequestEmailAddition,
  useRequestEmailChange,
  useVerifyEmailAddition,
  useVerifyEmailChange,
} from "@/api/setting/api.user";
import TextField from "@/components/forms/fields/TextField";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Form } from "@/components/ui/form";
import {
  AddEmailFormValues,
  ChangeEmailFormValues,
  createAddEmailSchema,
  createChangeEmailSchema,
  createVerifyEmailSchema,
  VerifyEmailFormValues,
} from "@/components/schema/email-verification.schema";
import { useLanguage } from "@/hooks/language.hook";
import { UserInfo } from "@/components/interface/user/user.interface";

type EmailFlow = {
  mode: "add" | "change";
  email: string;
  challengeId: string | null;
};

function getErrorMessage(error: unknown, fallback: string) {
  if (!isAxiosError(error)) {
    return fallback;
  }

  const message = error.response?.data?.message;
  if (typeof message === "string") {
    return message;
  }
  if (Array.isArray(message)) {
    return message.join(", ");
  }
  return fallback;
}

interface Props {
  user: UserInfo | null;
}

export default function EmailVerificationForm({ user }: Props) {
  const { t } = useLanguage();
  const [isChanging, setIsChanging] = useState(false);
  const [emailFlow, setEmailFlow] = useState<EmailFlow | null>(null);
  const [resendSeconds, setResendSeconds] = useState(0);

  const validationMessages = useMemo(
    () => ({
      emailRequired: t("setting.profile.email.validation.emailRequired"),
      emailInvalid: t("setting.profile.email.validation.emailInvalid"),
      passwordRequired: t("setting.profile.email.validation.passwordRequired"),
      codeInvalid: t("setting.profile.email.validation.codeInvalid"),
    }),
    [t],
  );
  const addEmailSchema = useMemo(
    () => createAddEmailSchema(validationMessages),
    [validationMessages],
  );
  const changeEmailSchema = useMemo(
    () => createChangeEmailSchema(validationMessages),
    [validationMessages],
  );
  const verifyEmailSchema = useMemo(
    () => createVerifyEmailSchema(validationMessages),
    [validationMessages],
  );

  const addForm = useForm<AddEmailFormValues>({
    resolver: zodResolver(addEmailSchema),
    defaultValues: { email: "" },
  });
  const changeForm = useForm<ChangeEmailFormValues>({
    resolver: zodResolver(changeEmailSchema),
    defaultValues: { email: "", currentPassword: "" },
  });
  const verifyForm = useForm<VerifyEmailFormValues>({
    resolver: zodResolver(verifyEmailSchema),
    defaultValues: { code: "" },
  });

  const requestAddition = useRequestEmailAddition();
  const requestChange = useRequestEmailChange();
  const verifyAddition = useVerifyEmailAddition();
  const verifyChange = useVerifyEmailChange();

  const isVerified = Boolean(user?.email && user.emailVerifiedAt);
  const requestIsPending = requestAddition.isPending || requestChange.isPending;
  const verifyIsPending = verifyAddition.isPending || verifyChange.isPending;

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
    mode: EmailFlow["mode"],
    email: string,
    response: IEmailVerificationRequestResponse,
  ) => {
    setEmailFlow({
      mode,
      email,
      challengeId: response.challengeId ?? null,
    });
    setResendSeconds(Math.max(0, response.resendAfterSeconds ?? 0));
    verifyForm.reset();
    verifyAddition.reset();
    verifyChange.reset();
  };

  const handleAddEmail = (values: AddEmailFormValues) => {
    requestAddition.mutate(
      { email: values.email },
      {
        onSuccess: (response) =>
          handleRequestSuccess("add", values.email, response),
      },
    );
  };

  const handleChangeEmail = (values: ChangeEmailFormValues) => {
    requestChange.mutate(
      {
        email: values.email,
        currentPassword: values.currentPassword,
      },
      {
        onSuccess: (response) =>
          handleRequestSuccess("change", values.email, response),
      },
    );
  };

  const handleVerifyEmail = (values: VerifyEmailFormValues) => {
    if (!emailFlow?.challengeId) {
      return;
    }

    const verification = {
      email: emailFlow.email,
      challengeId: emailFlow.challengeId,
      code: values.code,
    };
    const onSuccess = () => {
      setEmailFlow(null);
      setIsChanging(false);
      setResendSeconds(0);
      addForm.reset();
      changeForm.reset();
      verifyForm.reset();
    };

    if (emailFlow.mode === "change") {
      verifyChange.mutate(verification, { onSuccess });
    } else {
      verifyAddition.mutate(verification, { onSuccess });
    }
  };

  const handleResend = () => {
    if (!emailFlow || resendSeconds > 0) {
      return;
    }

    if (emailFlow.mode === "change") {
      void changeForm.handleSubmit(handleChangeEmail)();
    } else {
      requestAddition.mutate(
        { email: emailFlow.email },
        {
          onSuccess: (response) =>
            handleRequestSuccess("add", emailFlow.email, response),
        },
      );
    }
  };

  const handleCancelFlow = () => {
    setEmailFlow(null);
    setResendSeconds(0);
    verifyForm.reset();
    requestAddition.reset();
    requestChange.reset();
    verifyAddition.reset();
    verifyChange.reset();
    if (emailFlow?.mode === "change") {
      setIsChanging(true);
    }
  };

  const handleCancelChange = () => {
    setIsChanging(false);
    changeForm.reset();
    requestChange.reset();
  };

  const requestError =
    emailFlow?.mode === "change" || isChanging
      ? requestChange.error
      : requestAddition.error;
  const verificationError =
    emailFlow?.mode === "change" ? verifyChange.error : verifyAddition.error;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5" />
          {t("setting.profile.email.title")}
        </CardTitle>
        <CardDescription>
          {t("setting.profile.email.description")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {emailFlow ? (
          <div className="space-y-4">
            <div className="rounded-lg border bg-muted/30 p-4">
              <p className="font-medium">
                {t("setting.profile.email.pending")}
              </p>
              <p className="text-sm">{emailFlow.email}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {emailFlow.challengeId
                  ? t("setting.profile.email.codeSent")
                  : t("setting.profile.email.challengeUnavailable")}
              </p>
            </div>

            {emailFlow.challengeId && (
              <Form {...verifyForm}>
                <form
                  onSubmit={verifyForm.handleSubmit(handleVerifyEmail)}
                  className="space-y-4"
                >
                  <TextField
                    name="code"
                    control={verifyForm.control}
                    label={t("setting.profile.email.verificationCode")}
                    placeholder="123456"
                    type="text"
                    disabled={verifyIsPending}
                  />
                  {Boolean(verificationError) && (
                    <p className="text-sm text-destructive" role="alert">
                      {getErrorMessage(
                        verificationError,
                        t("setting.profile.email.verifyFailed"),
                      )}
                    </p>
                  )}
                  <Button type="submit" disabled={verifyIsPending}>
                    {verifyIsPending && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    {t("setting.profile.email.verify")}
                  </Button>
                </form>
              </Form>
            )}

            <div className="flex flex-wrap items-center gap-3">
              {resendSeconds > 0 ? (
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  {t("setting.profile.email.resendAvailableIn", {
                    seconds: resendSeconds,
                  })}
                </p>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResend}
                  disabled={requestIsPending}
                >
                  {requestIsPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {emailFlow.challengeId
                    ? t("setting.profile.email.resend")
                    : t("setting.profile.email.requestCode")}
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                onClick={handleCancelFlow}
                disabled={requestIsPending || verifyIsPending}
              >
                {t("setting.profile.email.cancel")}
              </Button>
            </div>

            {Boolean(requestError) && (
              <p className="text-sm text-destructive" role="alert">
                {getErrorMessage(
                  requestError,
                  t("setting.profile.email.requestFailed"),
                )}
              </p>
            )}
          </div>
        ) : isVerified && !isChanging ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium">{user?.email}</p>
                <p className="text-sm text-muted-foreground">
                  {t("setting.profile.email.verified")}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsChanging(true);
                changeForm.reset({ email: "", currentPassword: "" });
                requestChange.reset();
              }}
            >
              <ShieldCheck className="mr-2 h-4 w-4" />
              {t("setting.profile.email.change")}
            </Button>
          </div>
        ) : isChanging ? (
          <Form {...changeForm}>
            <form
              onSubmit={changeForm.handleSubmit(handleChangeEmail)}
              className="space-y-4"
            >
              <p className="text-sm text-muted-foreground">
                {t("setting.profile.email.changeDescription", {
                  email: user?.email,
                })}
              </p>
              <TextField
                name="email"
                control={changeForm.control}
                label={t("setting.profile.email.address")}
                placeholder="name@example.com"
                type="email"
                disabled={requestIsPending}
              />
              <TextField
                name="currentPassword"
                control={changeForm.control}
                label={t("setting.profile.email.currentPassword")}
                placeholder="••••••••"
                secureTextEntry
                disabled={requestIsPending}
              />
              {Boolean(requestError) && (
                <p className="text-sm text-destructive" role="alert">
                  {getErrorMessage(
                    requestError,
                    t("setting.profile.email.requestFailed"),
                  )}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={requestIsPending}>
                  {requestIsPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {t("setting.profile.email.sendCode")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleCancelChange}
                  disabled={requestIsPending}
                >
                  {t("setting.profile.email.cancel")}
                </Button>
              </div>
            </form>
          </Form>
        ) : (
          <Form {...addForm}>
            <form
              onSubmit={addForm.handleSubmit(handleAddEmail)}
              className="space-y-4"
            >
              {user?.email && !isVerified && (
                <p className="text-sm text-muted-foreground">
                  {t("setting.profile.email.notVerified", {
                    email: user.email,
                  })}
                </p>
              )}
              <TextField
                name="email"
                control={addForm.control}
                label={t("setting.profile.email.address")}
                placeholder="name@example.com"
                type="email"
                disabled={requestIsPending}
              />
              {Boolean(requestError) && (
                <p className="text-sm text-destructive" role="alert">
                  {getErrorMessage(
                    requestError,
                    t("setting.profile.email.requestFailed"),
                  )}
                </p>
              )}
              <Button type="submit" disabled={requestIsPending}>
                {requestIsPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {t("setting.profile.email.sendCode")}
              </Button>
            </form>
          </Form>
        )}
      </CardContent>
    </Card>
  );
}
