import { useMutate, useFetch } from "@/hooks/query.hook";

import { useToast } from "@/hooks/use-toast";
import endpoints from "@/lib/endpoints";
import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { queryKeys } from "@/lib/queryKeys";
import { ISubscription } from "@/components/interface/subscription/subscription.interface";

interface SubscriptionResponse {
  data: ISubscription;
  msg?: string;
}

export const useFetchSubscription = (
  companyId: string | undefined,
  enabled: boolean = true,
) => {
  return useFetch<SubscriptionResponse>(endpoints.SUBSCRIPTION + "/mine", {
    queryKey: queryKeys.subscription.mine(companyId ?? "unknown"),
    enabled,
    staleTime: 0,
    retry: (failureCount, error) => {
      if (isAxiosError(error) && error.response) {
        return error.response.status >= 500 && failureCount < 2;
      }
      return failureCount < 2;
    },
  });
};

export const useCreateTrialSubscription = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const onError = (error: unknown) => {
    const message = isAxiosError<{ message?: string }>(error)
      ? error.response?.data?.message
      : undefined;
    toast({
      title: "Error",
      description: message || "Failed to start trial",
      variant: "destructive",
    });
  };

  const onSuccess = () => {
    queryClient.invalidateQueries({
      queryKey: queryKeys.subscription.root,
    });
    queryClient.invalidateQueries({ queryKey: ["company"] });
    toast({
      title: "Trial Started!",
      description: "Your free trial has been activated successfully.",
    });
  };

  return useMutate(endpoints.SUBSCRIPTION + "/trial", "post", {
    onSuccess,
    onError,
  });
};
