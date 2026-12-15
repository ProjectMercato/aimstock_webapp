"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";

import CheckboxField from "@/components/forms/fields/CheckboxField";
import TextField from "@/components/forms/fields/TextField";
import { SignUpPayload, SignUpInput, createSignUpSchema } from "@/components/schema/auth.schema";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useLanguage } from "@/hooks/language.hook";
import { getAuthErrorMessage } from "./authForm.utils";

interface Props {
  isPending: boolean;
  error: unknown;
  onSubmit: (values: SignUpPayload) => void;
}

export default function SignUpForm({ isPending, error, onSubmit }: Props) {
  const { t } = useLanguage();
  const validationMessages = useMemo(
    () => ({
      nameRequired: t("auth.validation.nameRequired"),
      nameMinLength: t("auth.validation.nameMinLength"),
      emailRequired: t("auth.validation.emailRequired"),
      emailInvalid: t("auth.validation.emailInvalid"),
      phoneRequired: t("auth.validation.phoneRequired"),
      phoneInvalid: t("auth.validation.phoneInvalid"),
      companyNameRequired: t("auth.validation.companyNameRequired"),
      companyNameMinLength: t("auth.validation.companyNameMinLength"),
      passwordRequired: t("auth.validation.passwordRequired"),
      passwordMinLength: t("auth.validation.passwordMinLength"),
      confirmPasswordRequired: t("auth.validation.confirmPasswordRequired"),
      passwordsDoNotMatch: t("auth.validation.passwordsDoNotMatch"),
      termsRequired: t("auth.validation.termsRequired"),
    }),
    [t],
  );
  const schema = useMemo(
    () => createSignUpSchema(validationMessages),
    [validationMessages],
  );
  const form = useForm<SignUpInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      companyName: "",
      phoneNumber: "",
      password: "",
      confirmPassword: "",
      acceptedTerms: false,
    },
  });

  const handleSubmit = (values: SignUpInput) => {
    onSubmit({
      name: values.name,
      email: values.email,
      companyName: values.companyName,
      phoneNumber: values.phoneNumber,
      password: values.password,
    });
  };

  const termsLabel = (
    <p>
      {t("auth.register.agreeTo")}{" "}
      <Link
        href="https://aimstock.aimtechgroups.com/terms"
        className="font-medium text-primary hover:underline whitespace-nowrap"
      >
        {t("auth.register.terms")}
      </Link>{" "}
      {t("auth.register.and")}{" "}
      <Link
        href="https://aimstock.aimtechgroups.com/privacy"
        className="font-medium text-primary hover:underline whitespace-nowrap"
      >
        {t("auth.register.privacy")}
      </Link>{" "}
      {t("auth.register.agreeSuffix")}
    </p>
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <TextField
          control={form.control}
          name="name"
          label={t("auth.form.fullName")}
          placeholder={t("auth.form.fullNamePlaceholder")}
          disabled={isPending}
        />

        <TextField
          control={form.control}
          name="email"
          label={t("auth.form.email")}
          placeholder={t("auth.form.emailPlaceholder")}
          type="email"
          disabled={isPending}
        />

        <TextField
          control={form.control}
          name="companyName"
          label={t("auth.form.companyName")}
          placeholder={t("auth.form.companyNamePlaceholder")}
          disabled={isPending}
        />

        <TextField
          control={form.control}
          name="phoneNumber"
          label={t("auth.form.phoneNumber")}
          placeholder={t("auth.form.phonePlaceholder")}
          type="tel"
          disabled={isPending}
        />

        <TextField
          control={form.control}
          name="password"
          label={t("auth.form.password")}
          placeholder={t("auth.form.passwordPlaceholder")}
          secureTextEntry
          disabled={isPending}
        />

        <TextField
          control={form.control}
          name="confirmPassword"
          label={t("auth.form.confirmPassword")}
          placeholder={t("auth.form.confirmPasswordPlaceholder")}
          secureTextEntry
          disabled={isPending}
        />

        <CheckboxField
          control={form.control}
          name="acceptedTerms"
          labelContent={termsLabel}
          disabled={isPending}
        />

        {Boolean(error) && (
          <p className="text-sm text-destructive" role="alert">
            {getAuthErrorMessage(error, t("auth.register.requestFailed"))}
          </p>
        )}

        <Button
          type="submit"
          className="h-11 w-full text-base font-medium"
          disabled={isPending}
        >
          {isPending ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              {t("auth.register.sendingCode")}
            </>
          ) : (
            t("auth.register.continueToVerification")
          )}
        </Button>
      </form>
    </Form>
  );
}
