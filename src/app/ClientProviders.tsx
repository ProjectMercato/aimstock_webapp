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
  } = useSubscription();

  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted) return;

    const isAuthPage = pathname.startsWith("/auth");
    const isBlockedPage = pathname.startsWith("/blocked");
    const isSetupPage = pathname.startsWith("/setup");
    // Billing & plans in settings must be reachable even when expired
    const isSubscriptionSettingPage = pathname.startsWith(
      "/setting/subscription",
    );

    console.log("pathname:", pathname);

    // ── Step 1: Auth check ────────────────────────────────────────────────────
    if (!accessToken) {
      if (!isAuthPage) {
        router.replace("/auth/login");
      }
      return;
    }

    // Wait for subscription context to fully initialise
    if (!isInitialized || subLoading) return;

    console.log(
      "step 1 passed: accessToken exists and subscription context is initialized",
    );

    // ── Step 2: No subscription at all (first-time user) ─────────────────────
    // subscription === null means they have NEVER had a subscription.
    if (!subscription) {
      const isAllowed =
        isAuthPage || isBlockedPage || isSubscriptionSettingPage;
      if (!isAllowed) {
        router.replace("/blocked/plans");
        return;
      }
      // Prevent first-time users from landing on /blocked/pay
      if (pathname === "/blocked/pay") {
        router.replace("/blocked/plans");
      }
      return;
    }

    console.log("step 2 passed: subscription exists");

    // ── Step 3: Expired / cancelled subscription ──────────────────────────────
    // subscription exists but isExpired === true (EXPIRED or CANCELED status).
    if (isExpired) {
      const isAllowed =
        isAuthPage || pathname === "/blocked/pay" || isSubscriptionSettingPage;
      if (!isAllowed) {
        router.replace("/blocked/pay");
        return;
      }
      // Prevent expired users from landing on /blocked/plans (that's for first-timers)
      if (pathname === "/blocked/plans") {
        router.replace("/blocked/pay");
      }
      return;
    }

    // ── Step 4: Active subscription — check company setup ────────────────────
    if (company && company.setupStep !== 4) {
      if (!isSetupPage) {
        router.replace("/setup");
      }
      return;
    }

    // ── Step 5: Fully authenticated & set-up — land on dashboard ─────────────
    const isAppRoot = pathname === "/";
    if (isAuthPage || isAppRoot) {
      router.replace("/dashboard");
    } else if (isBlockedPage) {
      // Active users shouldn't be on /blocked pages
      router.replace("/dashboard");
    }
  }, [
    isMounted,
    accessToken,
    company,
    subscription,
    isExpired,
    isInitialized,
    subLoading,
    pathname,
    router,
  ]);

  const isAuthPage = pathname.startsWith("/auth");

  const isRedirectPending =
    isMounted &&
    ((!accessToken && !isAuthPage) ||
      (accessToken && (!isInitialized || subLoading)));

  if (!isMounted || authLoading || isRedirectPending) {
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
