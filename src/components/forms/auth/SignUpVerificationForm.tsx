"use client";

import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MailCheck } from "lucide-react";

import OneTimeCodeField from "@/components/forms/fields/OneTimeCodeField";
import {
  createVerificationCodeSchema,
  VerificationCodeInput,
} from "@/components/schema/auth.schema";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useLanguage } from "@/hooks/language.hook";
import { getAuthErrorMessage } from "./authForm.utils";

interface Props {
  email: string;
  challengeId: string | null;
  resendSeconds: number;
  isVerifying: boolean;
  isResending: boolean;
  verificationError: unknown;
  requestError: unknown;
  onSubmit: (code: string) => void;
  onResend: () => void;
  onCancel: () => void;
}

export default function SignUpVerificationForm({
  email,
  challengeId,
  resendSeconds,
  isVerifying,
  isResending,
  verificationError,
  requestError,
  onSubmit,
  onResend,
  onCancel,
}: Props) {
  const { t } = useLanguage();
  const codeSchema = useMemo(
    () =>
      createVerificationCodeSchema({
        codeInvalid: t("auth.validation.codeInvalid"),
      }),
    [t],
  );
  const form = useForm<VerificationCodeInput>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: "" },
  });

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-4">
        <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div className="min-w-0">
          <p className="font-medium">{t("auth.register.checkYourEmail")}</p>
          <p className="break-all text-sm text-muted-foreground">{email}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {challengeId
              ? t("auth.register.codeSent")
              : t("auth.register.challengeUnavailable")}
          </p>
        </div>
      </div>

      {challengeId && (
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(({ code }) => onSubmit(code))}
            className="space-y-5"
          >
            <OneTimeCodeField
              control={form.control}
              name="code"
              label={t("auth.verification.codeLabel")}
              description={t("auth.verification.codeHelp")}
              disabled={isVerifying}
            />

            {Boolean(verificationError) && (
              <p className="text-sm text-destructive" role="alert">
                {getAuthErrorMessage(
                  verificationError,
                  t("auth.verification.verifyFailed"),
                )}
              </p>
            )}

            <Button
              type="submit"
              className="h-11 w-full"
              disabled={isVerifying || !challengeId}
            >
              {isVerifying && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("auth.verification.verifyAndCreateAccount")}
            </Button>
          </form>
        </Form>
      )}

      {Boolean(requestError) && (
        <p className="text-sm text-destructive" role="alert">
          {getAuthErrorMessage(
            requestError,
            t("auth.register.requestFailed"),
          )}
        </p>
      )}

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
            onClick={onResend}
            disabled={isResending}
          >
            {isResending && <Loader2 className="h-4 w-4 animate-spin" />}
            {challengeId
              ? t("auth.verification.resendCode")
              : t("auth.verification.requestCode")}
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          disabled={isVerifying || isResending}
        >
          {t("auth.verification.useDifferentDetails")}
        </Button>
      </div>
    </div>
  );
}
