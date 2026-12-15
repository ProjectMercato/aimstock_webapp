import { z } from "zod";

interface EmailValidationMessages {
  emailRequired: string;
  emailInvalid: string;
  passwordRequired: string;
  codeInvalid: string;
}

const emailField = (messages: EmailValidationMessages) =>
  z.string().trim().min(1, messages.emailRequired).email(messages.emailInvalid);

export const createAddEmailSchema = (messages: EmailValidationMessages) =>
  z.object({
    email: emailField(messages),
  });

export const createChangeEmailSchema = (messages: EmailValidationMessages) =>
  z.object({
    email: emailField(messages),
    currentPassword: z.string().min(1, messages.passwordRequired),
  });

export const createVerifyEmailSchema = (messages: EmailValidationMessages) =>
  z.object({
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, messages.codeInvalid),
  });

export type AddEmailFormValues = z.infer<
  ReturnType<typeof createAddEmailSchema>
>;
export type ChangeEmailFormValues = z.infer<
  ReturnType<typeof createChangeEmailSchema>
>;
export type VerifyEmailFormValues = z.infer<
  ReturnType<typeof createVerifyEmailSchema>
>;
