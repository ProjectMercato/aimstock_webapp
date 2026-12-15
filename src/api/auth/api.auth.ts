import { useMutate } from "@/hooks/query.hook";
import { ILogin, IRegistration } from "@/components/interface/interface.auth";
import endpoints from "@/lib/endpoints";
import { isAxiosError } from "axios";
import { loginUser } from "@/redux/slices/userAuthSlice";
import { useDispatch } from "react-redux";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import {
  CompanyInfo,
  UserInfo,
} from "@/components/interface/user/user.interface";

export interface ApiEnvelope<T> {
  data: T;
  message?: string;
}

export type ApiResponse<T> = T | ApiEnvelope<T>;

interface AuthenticatedPayload {
  accessToken: string;
  refreshToken: string;
  company: Omit<CompanyInfo, "subscription">;
  subscription: CompanyInfo["subscription"];
  user: UserInfo & { id?: string };
}

export interface SignUpVerificationResponse {
  message: string;
  deliveryStatus: "queued" | "cooldown";
  expiresInSeconds: number;
  resendAfterSeconds: number;
  challengeId?: string;
}

export interface VerifySignUpRequest extends IRegistration {
  challengeId: string;
  code: string;
}

export interface PasswordRecoveryRequest {
  phoneNumber: string;
}

export interface PasswordRecoveryResponse {
  message: string;
  maskedEmail: string | null;
  deliveryStatus: "queued" | "cooldown" | "unavailable";
  recoveryHint: string;
  retryAfterSeconds?: number;
}

export interface VerifyPasswordRecoveryRequest extends PasswordRecoveryRequest {
  code: string;
}

export interface VerifyPasswordRecoveryResponse {
  resetToken: string;
}

export interface ResetPasswordRequest {
  resetToken: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  message: string;
}

export const unwrapAuthResponse = <T>(response: ApiResponse<T>): T => {
  if (
    typeof response === "object" &&
    response !== null &&
    "data" in response
  ) {
    return (response as ApiEnvelope<T>).data;
  }

  return response as T;
};

const useCompleteAuthentication = () => {
  const dispatch = useDispatch();
  const router = useRouter();

  return (response: ApiResponse<AuthenticatedPayload>) => {
    const payload = unwrapAuthResponse(response);

    dispatch(
      loginUser({
        accessToken: payload.accessToken,
        refreshToken: payload.refreshToken,
        company: {
          id: payload.company.id,
          name: payload.company.name,
          setupStep: payload.company.setupStep,
          subscription: payload.subscription,
        },
        user: {
          userId: payload.user.userId || payload.user.id,
          name: payload.user.name,
          role: payload.user.role,
          phoneNumber: payload.user.phoneNumber,
          email: payload.user.email ?? null,
          emailVerifiedAt: payload.user.emailVerifiedAt ?? null,
        },
      }),
    );

    window.setTimeout(() => {
      router.replace("/");
    }, 300);
  };
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (!isAxiosError<{ message?: unknown }>(error)) {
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
};

export const useSignIn = () => {
  const { toast } = useToast();
  const completeAuthentication = useCompleteAuthentication();

  return useMutate<ILogin, ApiResponse<AuthenticatedPayload>>(
    endpoints.SIGNIN,
    "post",
    {
      onError: (error) =>
        toast({
          title: "Error",
          description: getErrorMessage(error, "Login failed"),
          variant: "destructive",
        }),
      onSuccess: (response) => {
        toast({ title: "Success", description: "Logged in successfully" });
        completeAuthentication(response);
      },
    },
  );
};

export const useRequestSignUpVerification = () =>
  useMutate<IRegistration, ApiResponse<SignUpVerificationResponse>>(
    endpoints.SIGNUP,
    "post",
  );

export const useVerifySignUp = () => {
  const completeAuthentication = useCompleteAuthentication();

  return useMutate<
    VerifySignUpRequest,
    ApiResponse<AuthenticatedPayload>
  >(endpoints.SIGNUP_VERIFY, "post", {
    onSuccess: completeAuthentication,
  });
};

export const useRequestPasswordRecovery = () =>
  useMutate<PasswordRecoveryRequest, ApiResponse<PasswordRecoveryResponse>>(
    endpoints.PASSWORD_RECOVERY,
    "post",
  );

export const useVerifyPasswordRecovery = () =>
  useMutate<
    VerifyPasswordRecoveryRequest,
    ApiResponse<VerifyPasswordRecoveryResponse>
  >(endpoints.PASSWORD_RECOVERY_VERIFY, "post");

export const useResetPassword = () =>
  useMutate<ResetPasswordRequest, ApiResponse<ResetPasswordResponse>>(
    endpoints.PASSWORD_RECOVERY_RESET,
    "post",
  );
