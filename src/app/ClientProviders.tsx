"use client";

import React, { useEffect, useState } from "react";
import ReactQueryProvider from "@/components/providers/ReactQueryProvider";
import { Toaster } from "@/components/ui/toaster";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { store, persistor } from "@/redux/store";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import {
  SubscriptionProvider,
  useSubscription,
} from "@/context/SubscriptionContext";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { useRouter, usePathname } from "next/navigation";
import { useAppSelector } from "@/redux/hooks";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import "@/i18n";

function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || "";

  const {
    accessToken,
    company,
    loading: authLoading,
  } = useAppSelector((state) => state.userAuth);

  const {
    subscription,
    isInitialized,
    loading: subLoading,
    isExpired,
    error: subscriptionError,
    refetch: refetchSubscription,
  } = useSubscription();

  const [isMounted, setIsMounted] = useState(false);
  const isAuthPage = pathname.startsWith("/auth");
  const isBlockedPage = pathname.startsWith("/blocked");
  const isSetupPage = pathname.startsWith("/setup");
  const isSubscriptionSettingPage = pathname.startsWith(
    "/setting/subscription",
  );

  useEffect(() => {
    setIsMounted(true);
  }, []);

  let redirectPath: string | null = null;
  let isCurrentRouteAllowed = false;

  // Step 1: Authentication
  if (!accessToken) {
    redirectPath = "/auth/login";
    isCurrentRouteAllowed = isAuthPage;
  } else if (isInitialized && !subLoading) {
    // Step 2: A first-time user has no subscription.
    if (!subscription) {
      redirectPath = "/blocked/plans";
      isCurrentRouteAllowed =
        pathname.startsWith("/blocked/plans") || isSubscriptionSettingPage;
    } else if (isExpired) {
      // Step 3: Expired and cancelled subscriptions must go to payment.
      redirectPath = "/blocked/pay";
      isCurrentRouteAllowed =
        pathname.startsWith("/blocked/pay") || isSubscriptionSettingPage;
    } else if (company && company.setupStep !== 4) {
      // Step 4: Only subscribed users proceed through company setup.
      redirectPath = "/setup";
      isCurrentRouteAllowed = isSetupPage;
    } else {
      // Step 5: A fully ready user belongs in the application.
      redirectPath = "/dashboard";
      isCurrentRouteAllowed =
        !isAuthPage &&
        !isBlockedPage &&
        !isSetupPage &&
        pathname !== "/";
    }
  }

  useEffect(() => {
    if (!isMounted || authLoading || !redirectPath || isCurrentRouteAllowed) {
      return;
    }
    router.replace(redirectPath);
  }, [
    isMounted,
    authLoading,
    redirectPath,
    isCurrentRouteAllowed,
    router,
  ]);

  const isRoutePending =
    !accessToken
      ? !isAuthPage
      : !isInitialized || subLoading || !isCurrentRouteAllowed;

  if (!isMounted || authLoading || isRoutePending) {
    if (
      isMounted &&
      accessToken &&
      !subLoading &&
      !isInitialized &&
      subscriptionError
    ) {
      return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-background p-6 text-center">
          <p className="text-sm text-destructive">{subscriptionError}</p>
          <Button onClick={() => void refetchSubscription()}>
            Retry subscription check
          </Button>
        </div>
      );
    }

    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return <>{children}</>;
}

export default function ClientProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <ReactQueryProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <SubscriptionProvider>
              <AuthGuard>{children}</AuthGuard>
            </SubscriptionProvider>
            <Toaster />
            <SonnerToaster position="top-right" expand={true} richColors />
          </ThemeProvider>
        </ReactQueryProvider>
      </PersistGate>
    </Provider>
  );
}
