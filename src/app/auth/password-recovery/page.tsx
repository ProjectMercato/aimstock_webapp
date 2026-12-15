"use client";

import Link from "next/link";

import PasswordRecoveryForm from "@/components/forms/auth/PasswordRecoveryForm";
import { useLanguage } from "@/hooks/language.hook";

export default function PasswordRecoveryPage() {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col space-y-6 p-4">
      <div className="flex flex-col space-y-2 text-center lg:text-left">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          {t("auth.recovery.pageTitle")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t("auth.recovery.pageDescription")}
        </p>
      </div>

      <PasswordRecoveryForm />

      <div className="text-center text-sm">
        <Link
          href="/auth/login"
          className="font-semibold text-primary transition-colors hover:text-primary/80 hover:underline"
        >
          {t("auth.recovery.returnToLogin")}
        </Link>
      </div>
    </div>
  );
}
