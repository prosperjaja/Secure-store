"use client";

import { ReactNode, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader } from "@mantine/core";

import { useAuth } from "../../contexts/auth-context";
import { useMeCheck } from "../../hooks/auth/use-me";
import { canAccessRoute } from "../../config/route-access";
import { postLoginPath, signInUrl } from "../../lib/session";
import { isLeavingForSignIn } from "../../lib/axios-config";

const FullPageLoader = () => (
  <div className="flex flex-1 h-[100dvh] w-full items-center justify-center">
    <Loader size="sm" />
  </div>
);

/**
 * Gate for the authenticated app. Sends signed-out visitors to sign-in
 * (remembering where they were headed) and bounces a persona off routes
 * that aren't theirs, so nobody lands on a screen that can only 403.
 */
export const RouteGuard = ({ children }: { children: ReactNode }) => {
  const { user, isAuthenticated, isLoading, sessionExpired } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const allowed = Boolean(user && canAccessRoute(pathname, user.role));
  // Distinguishes "signed out just now" (explicit logout — don't carry the
  // old page into the next person's sign-in) from a cold, signed-out visit.
  const wasAuthenticated = useRef(false);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      // A refused session is already loading sign-in, with its reason.
      if (isLeavingForSignIn()) return;
      const { search } = window.location;
      router.replace(
        wasAuthenticated.current
          ? "/sign-in"
          : signInUrl({
              expired: sessionExpired,
              next: `${pathname}${search}`,
            }),
      );
    } else if (!allowed) {
      router.replace("/dashboard");
    }
  }, [isLoading, isAuthenticated, allowed, sessionExpired, pathname, router]);

  useEffect(() => {
    if (isAuthenticated) wasAuthenticated.current = true;
  }, [isAuthenticated]);

  if (isLoading || !isAuthenticated || !allowed) return <FullPageLoader />;
  return <>{children}</>;
};

/**
 * Inverse gate for the sign-in screens: a signed-in user goes straight on
 * (to `?next=` or their dashboard) instead of seeing the form again. Also
 * fires right after a successful sign-in, so it must agree with the login
 * hooks on the destination.
 *
 * It redirects only once /users/me confirms the stored session is live. A
 * token the backend refuses (e.g. after a secret rotation) gets a 401, the
 * interceptor clears it, and the form shows — instead of bouncing the desk
 * or a reset link to /dashboard and back to the personal sign-in (FE-19).
 */
export const GuestGuard = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const me = useMeCheck();
  const router = useRouter();
  const verified = isAuthenticated && me.isSuccess;

  useEffect(() => {
    if (!isLoading && verified) router.replace(postLoginPath());
  }, [isLoading, verified, router]);

  const checking = isAuthenticated && me.isPending;
  if (isLoading || verified || checking) return <FullPageLoader />;
  return <>{children}</>;
};
