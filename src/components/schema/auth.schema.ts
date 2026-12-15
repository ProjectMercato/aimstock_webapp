import { z } from "zod";

const phoneNumberPattern =
  /^(09[0-9]{8}|07[0-9]{8}|\+2519[0-9]{8}|\+2517[0-9]{8})$/;

export interface SignUpValidationMessages {
  nameRequired: string;
  nameMinLength: string;
  emailRequired: string;
  emailInvalid: string;
  phoneRequired: string;
  phoneInvalid: string;
  companyNameRequired: string;
  companyNameMinLength: string;
  passwordRequired: string;
  passwordMinLength: string;
  confirmPasswordRequired: string;
  passwordsDoNotMatch: string;
  termsRequired: string;
}

export const createSignUpSchema = (messages: SignUpValidationMessages) =>
  z
    .object({
    name: z
      .string()
      .trim()
      .min(5, messages.nameMinLength)
      .nonempty(messages.nameRequired),

    email: z
      .string()
      .trim()
      .email(messages.emailInvalid)
      .nonempty(messages.emailRequired),

    phoneNumber: z
      .string()
      .trim()
      .regex(phoneNumberPattern, messages.phoneInvalid)
      .nonempty(messages.phoneRequired),

    companyName: z
      .string()
      .trim()
      .min(5, messages.companyNameMinLength)
      .nonempty(messages.companyNameRequired),

    password: z
      .string()
      .trim()
      .min(6, messages.passwordMinLength)
      .nonempty(messages.passwordRequired),

    confirmPassword: z
      .string()
      .trim()
      .nonempty(messages.confirmPasswordRequired),
    acceptedTerms: z
      .boolean()
      .refine((val) => val === true, messages.termsRequired),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: messages.passwordsDoNotMatch,
      path: ["confirmPassword"],
    });

export interface CodeValidationMessages {
  codeInvalid: string;
}

export const createVerificationCodeSchema = (
  messages: CodeValidationMessages,
) =>
  z.object({
    code: z.string().regex(/^\d{6}$/, messages.codeInvalid),
  });

export interface PhoneValidationMessages {
  phoneRequired: string;
  phoneInvalid: string;
}

export const createRecoveryPhoneSchema = (
  messages: PhoneValidationMessages,
) =>
  z.object({
    phoneNumber: z
      .string()
      .trim()
      .regex(phoneNumberPattern, messages.phoneInvalid)
      .nonempty(messages.phoneRequired),
  });

export interface PasswordResetValidationMessages {
  passwordRequired: string;
  passwordMinLength: string;
  confirmPasswordRequired: string;
  passwordsDoNotMatch: string;
}

export const createPasswordResetSchema = (
  messages: PasswordResetValidationMessages,
) =>
  z
    .object({
      newPassword: z
        .string()
        .trim()
        .min(6, messages.passwordMinLength)
        .nonempty(messages.passwordRequired),
      confirmPassword: z
        .string()
        .trim()
        .nonempty(messages.confirmPasswordRequired),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: messages.passwordsDoNotMatch,
      path: ["confirmPassword"],
    });

export const signInSchema = z.object({
  phoneNumber: z
    .string()
    .trim()
    .regex(
      phoneNumberPattern,
      "Phone number must be a valid Ethiopian number (e.g. 0912345678 or +251912345678 0712345678 or +251712345678)",
    )
    .nonempty("Phone number is required"),

  password: z
    .string()
    .trim()
    .min(6, "Password must be at least 6 characters long")
    // .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    // .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    // .regex(/\d/, "Password must contain at least one number")
    // .regex(
    //   /[!@#$%^&*(),.?":{}|<>]/,
    //   "Password must contain at least one special character"
    // )
    .nonempty("Password is required"),
});

export type SignUpInput = z.infer<ReturnType<typeof createSignUpSchema>>;
export type SignUpPayload = Omit<
  SignUpInput,
  "confirmPassword" | "acceptedTerms"
>;
export type VerificationCodeInput = z.infer<
  ReturnType<typeof createVerificationCodeSchema>
>;
export type RecoveryPhoneInput = z.infer<
  ReturnType<typeof createRecoveryPhoneSchema>
>;
export type PasswordResetInput = z.infer<
  ReturnType<typeof createPasswordResetSchema>
>;
export type SignInInput = z.infer<typeof signInSchema>;
