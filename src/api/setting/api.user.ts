import endpoints from "@/lib/endpoints";
import { queryKeys } from "@/lib/queryKeys";
import { useMutate } from "@/hooks/query.hook";
import { updateUser, updateUserEmail } from "@/redux/slices/userAuthSlice";
import { AxiosError } from "axios";
import { useDispatch } from "react-redux";
import { toast } from "sonner";

const onErrorNotification = (error: any) => {
  toast.error(
    error.response?.data?.message ||
      error.response?.data?.msg ||
      "An error occurred",
  );
};

const onSuccessNotification = (data: any) => {
  toast.success(data?.message || data?.msg || "Success!");
};

export interface IUpdateProfile {
  name: string;
  phoneNumber?: string;
}

export interface IChangePassword {
  currentPassword: string;
  newPassword: string;
}

export interface IAddEmailRequest {
  email: string;
}

export interface IChangeEmailRequest extends IAddEmailRequest {
  currentPassword: string;
}

export interface IEmailVerificationRequest extends IAddEmailRequest {
  challengeId: string;
  code: string;
}

export interface IEmailVerificationRequestResponse {
  message: string;
  deliveryStatus: "queued" | "cooldown";
  expiresInSeconds: number;
  resendAfterSeconds: number;
  challengeId?: string;
}

export interface IEmailVerificationResponse {
  message: string;
  data: {
    email: string;
    emailVerifiedAt: string;
  };
}

export const useRequestEmailAddition = () =>
  useMutate<IAddEmailRequest, IEmailVerificationRequestResponse>(
    endpoints.EMPLOYEE + "/email",
    "post",
  );

export const useRequestEmailChange = () =>
  useMutate<IChangeEmailRequest, IEmailVerificationRequestResponse>(
    endpoints.EMPLOYEE + "/email/change",
    "post",
  );

const useVerifyEmail = (url: string) => {
  const dispatch = useDispatch();

  return useMutate<IEmailVerificationRequest, IEmailVerificationResponse>(
    url,
    "post",
    {
      onSuccess: (response) => {
        dispatch(updateUserEmail(response.data));
      },
    },
  );
};

export const useVerifyEmailAddition = () =>
  useVerifyEmail(endpoints.EMPLOYEE + "/email/verify");

export const useVerifyEmailChange = () =>
  useVerifyEmail(endpoints.EMPLOYEE + "/email/change/verify");

export const useUpdateUserProfile = () => {
  const dispatch = useDispatch();

  const onError = (error: AxiosError | any) => {
    onErrorNotification(error);
  };
  const onSuccess = (data: any) => {
    if (data.data?.name) dispatch(updateUser(data.data));
    onSuccessNotification("Profile updated successfully");
  };

  return useMutate<IUpdateProfile>(
    endpoints.EMPLOYEE + "/update-profile",
    "put",
    {
      onError,
      onSuccess,
      queryKey: [queryKeys.user.root],
    },
  );
};

export const useChangePassword = () => {
  const onError = (error: AxiosError | any) => {
    onErrorNotification(error);
  };
  const onSuccess = (data: any) => {
    onSuccessNotification("Password changed successfully");
  };

  return useMutate<IChangePassword>(
    endpoints.EMPLOYEE + "/change-password",
    "put",
    { onError, onSuccess },
  );
};
