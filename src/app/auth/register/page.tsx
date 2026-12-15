"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  ApiResponse,
  SignUpVerificationResponse,
  unwrapAuthResponse,
  useRequestSignUpVerification,
  useVerifySignUp,
} from "@/api/auth/api.auth";
import SignUpForm from "@/components/forms/auth/SignUpForm";
import SignUpVerificationForm from "@/components/forms/auth/SignUpVerificationForm";
import { SignUpPayload } from "@/components/schema/auth.schema";
import { useLanguage } from "@/hooks/language.hook";

type RegistrationStep = "details" | "verification";

export default function RegisterPage() {
  const { t } = useLanguage();
  const [step, setStep] = useState<RegistrationStep>("details");
  const [signupDetails, setSignupDetails] = useState<SignUpPayload | null>(null);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [codeFormKey, setCodeFormKey] = useState(0);
  const requestVerification = useRequestSignUpVerification();
  const verifySignUp = useVerifySignUp();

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

  const handleCodeRequestSuccess = (
    response: ApiResponse<SignUpVerificationResponse>,
    keepExistingChallenge = false,
  ) => {
    const payload = unwrapAuthResponse(response);
    setChallengeId((current) =>
      payload.challengeId ?? (keepExistingChallenge ? current : null),
    );
    setResendSeconds(Math.max(0, payload.resendAfterSeconds));
    setCodeFormKey((key) => key + 1);
    verifySignUp.reset();
    setStep("verification");
  };

  const handleSubmitDetails = (values: SignUpPayload) => {
    requestVerification.mutate(values, {
      onSuccess: (response) => {
        setSignupDetails(values);
        handleCodeRequestSuccess(response);
      },
    });
  };

  const handleResend = () => {
    if (!signupDetails || resendSeconds > 0) {
      return;
    }

    requestVerification.mutate(signupDetails, {
      onSuccess: (response) => handleCodeRequestSuccess(response, true),
    });
  };

  const handleVerify = (code: string) => {
    if (!signupDetails || !challengeId) {
      return;
    }

    verifySignUp.mutate({
      ...signupDetails,
      challengeId,
      code,
    });
  };

  const handleCancelVerification = () => {
    setStep("details");
    setSignupDetails(null);
    setChallengeId(null);
    setResendSeconds(0);
    requestVerification.reset();
    verifySignUp.reset();
  };

  return (
    <div className="flex flex-col space-y-6 p-4 pb-8">
      <div className="mt-4 flex flex-col space-y-2 text-center lg:mt-0 lg:text-left">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          {step === "details"
            ? t("auth.register.createAccount")
            : t("auth.register.verifyEmailTitle")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {step === "details"
            ? t("auth.register.registerPrompt")
            : t("auth.register.verifyEmailPrompt")}
        </p>
      </div>

      {step === "details" ? (
        <SignUpForm
          isPending={requestVerification.isPending}
          error={requestVerification.error}
          onSubmit={handleSubmitDetails}
        />
      ) : (
        <div className="space-y-5 rounded-xl border bg-card p-4 shadow-sm sm:p-6">
          {signupDetails && (
            <SignUpVerificationForm
              key={codeFormKey}
              email={signupDetails.email}
              challengeId={challengeId}
              resendSeconds={resendSeconds}
              isVerifying={verifySignUp.isPending}
              isResending={requestVerification.isPending}
              verificationError={verifySignUp.error}
              requestError={requestVerification.error}
              onSubmit={handleVerify}
              onResend={handleResend}
              onCancel={handleCancelVerification}
            />
          )}
        </div>
      )}

      <div className="pb-4 text-center text-sm">
        <span className="text-muted-foreground">
          {t("auth.register.alreadyHaveAccount")}{" "}
        </span>
        <Link
          href="/auth/login"
          className="font-semibold text-primary transition-colors hover:text-primary/80 hover:underline"
        >
          {t("auth.register.signIn")}
        </Link>
      </div>
    </div>
  );
}
