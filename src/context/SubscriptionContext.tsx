"use client";

import React, { createContext, useContext, useEffect } from "react";
import { useFetchSubscription } from "@/api/subscription/api.subscription";
import {
  ISubscription,
  ISubscriptionStatus,
} from "@/components/interface/subscription/subscription.interface";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/redux/store";
import { setSubscription } from "@/redux/slices/userAuthSlice";
import { isAxiosError } from "axios";

type SubscriptionContextValue = {
  subscription: ISubscription | null;
  isTrialing: boolean;
  isActive: boolean;
  isPastDue: boolean;
  isExpired: boolean;
  daysLeft?: number;
  isInitialized: boolean;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

const SubscriptionContext = createContext<SubscriptionContextValue | undefined>(
  undefined,
);

export const SubscriptionProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { company, accessToken } = useSelector(
    (state: RootState) => state.userAuth,
  );
  const dispatch = useDispatch();

  const sub = company?.subscription;
  const knownStatuses = [
    ISubscriptionStatus.TRIALING,
    ISubscriptionStatus.ACTIVE,
    ISubscriptionStatus.PAST_DUE,
    ISubscriptionStatus.EXPIRED,
    ISubscriptionStatus.CANCELED,
    ISubscriptionStatus.UNPAID,
  ];
  const hasKnownSubscription =
    sub === null ||
    (sub !== undefined && knownStatuses.includes(sub.status));
  const shouldFetch =
    !!accessToken && !!company?.id && !hasKnownSubscription;

  const {
    data,
    isFetching,
    isSuccess,
    error: queryError,
    refetch: refetchQuery,
  } = useFetchSubscription(company?.id, shouldFetch);

  const isNotFoundError =
    isAxiosError(queryError) && queryError.response?.status === 404;

  const loading = shouldFetch && isFetching;
  const isInitialized =
    !accessToken ||
    hasKnownSubscription ||
    ((isSuccess || isNotFoundError) && !loading);

  useEffect(() => {
    if (!hasKnownSubscription && isSuccess) {
      dispatch(setSubscription(data?.data ?? null));
    } else if (!hasKnownSubscription && isNotFoundError) {
      dispatch(setSubscription(null));
    }
  }, [data, dispatch, hasKnownSubscription, isNotFoundError, isSuccess]);

  let isTrialing = false;
  let isActive = false;
  let isPastDue = false;
  let isExpired = false;
  let daysLeft: number | undefined = undefined;

  const subscription = hasKnownSubscription
    ? sub ?? null
    : isSuccess
      ? data?.data ?? null
      : null;

  if (subscription) {
    const now = new Date();
    switch (subscription.status) {
      case ISubscriptionStatus.TRIALING:
        if (
          subscription.trialEndsAt &&
          new Date(subscription.trialEndsAt) <= now
        ) {
          isExpired = true;
        } else {
          isTrialing = true;
        }
        if (subscription.trialEndsAt && !isExpired) {
          const trialEnd = new Date(subscription.trialEndsAt);
          daysLeft = Math.ceil(
            (trialEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
          );
        }
        break;
      case ISubscriptionStatus.ACTIVE:
        if (
          subscription.currentPeriodEnd &&
          new Date(subscription.currentPeriodEnd) < now
        ) {
          const graceEnd = new Date(subscription.currentPeriodEnd);
          graceEnd.setDate(graceEnd.getDate() + 3);
          if (graceEnd < now) {
            isExpired = true;
          } else {
            isPastDue = true;
            daysLeft = Math.ceil(
              (graceEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
            );
          }
        } else {
          isActive = true;
        }
        break;
      case ISubscriptionStatus.PAST_DUE:
        if (subscription.currentPeriodEnd) {
          const periodEnd = new Date(subscription.currentPeriodEnd);
          const graceEnd = new Date(periodEnd);
          graceEnd.setDate(graceEnd.getDate() + 3);
          if (graceEnd < now) {
            isExpired = true;
          } else {
            isPastDue = true;
            daysLeft = Math.ceil(
              (graceEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
            );
          }
        } else {
          isPastDue = true;
        }
        break;
      case ISubscriptionStatus.CANCELED:
      case ISubscriptionStatus.EXPIRED:
        isExpired = true;
        break;
    }
  }

  const value: SubscriptionContextValue = {
    subscription,
    isTrialing,
    isActive,
    isPastDue,
    isExpired,
    daysLeft,
    isInitialized,
    loading,
    error: isNotFoundError
      ? null
      : queryError
        ? queryError instanceof Error
          ? queryError.message
          : "Unable to verify subscription."
        : null,
    refetch: async () => {
      const result = await refetchQuery();
      if (result.isSuccess) {
        dispatch(setSubscription(result.data?.data ?? null));
      }
    },
  };

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  );
};

export const useSubscription = () => {
  const context = useContext(SubscriptionContext);
  if (context === undefined) {
    throw new Error(
      "useSubscription must be used within a SubscriptionProvider",
    );
  }
  return context;
};
