"use client";

import { useQuery } from "@tanstack/react-query";
import { authRoutes } from "../../api";
import { useAuth, normalizeUser } from "../../contexts/auth-context";
import { useEffect } from "react";

export const ME_QUERY_KEY = ["auth", "me"] as const;

/**
 * Pulls the current user profile from /auth/me and syncs it into the
 * auth context so the UI always has the latest firstName / lastName /
 * role. Runs whenever we have a token.
 */
/** Fetches the current user; shared by useMe and useMeCheck (same key). */
export const fetchMe = async () => {
  const { data } = await authRoutes.me();
  return data.responseData;
};

/**
 * Side-effect-free view of the /users/me query — tells a caller whether the
 * stored session is actually live, without re-running useMe's context sync.
 */
export const useMeCheck = () => {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: fetchMe,
    enabled: isAuthenticated,
    staleTime: 60_000,
  });
};

export const useMe = () => {
  const { isAuthenticated, updateUser, user } = useAuth();

  const query = useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: fetchMe,
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!query.data) return;
    const incoming = normalizeUser(query.data);

    // The /auth/me response is the source of truth for profile fields, but
    // it does NOT carry the full `roles` array yet, nor the locally-selected
    // active role (role switching is a client-side concern). Preserve both
    // from the existing context so a refresh / background refetch doesn't
    // collapse a multi-role user back to a single role.
    const hadMultipleRoles = (user?.roles?.length ?? 0) > 1;
    const apiReturnedRoles = Array.isArray(query.data.roles) && query.data.roles.length > 0;

    if (hadMultipleRoles && !apiReturnedRoles && user) {
      incoming.roles = user.roles;
    }

    // Keep the persona the user chose (FE-3). normalizeUser defaults to the
    // highest role, which would silently flip a tenant admin acting as a
    // client back to admin on every refetch — and CLIENT-only routes such
    // as /me/pledges then answer 403. Only fall back when the chosen role
    // is no longer one the user holds.
    if (user?.role && incoming.roles?.includes(user.role)) {
      incoming.role = user.role;
    }

    // Security posture (transactionPinSet / twoFactorEnabled) is being rolled
    // out on /auth/me — until it's live there, the API value comes through
    // as `undefined` and would otherwise wipe out optimistic state we set
    // after a successful PIN/2FA mutation. Preserve the existing values
    // whenever the API didn't carry them. Once /me starts shipping the
    // fields, the API wins (we only fall back when the field is missing).
    if (user) {
      // A property of the session, not the account: /users/me never has it.
      incoming.idleTimeoutSeconds = user.idleTimeoutSeconds;
      if (query.data.transactionPinSet === undefined) {
        incoming.transactionPinSet = user.transactionPinSet;
        incoming.transactionPinUpdatedAt = user.transactionPinUpdatedAt;
      }
      if (query.data.twoFactorEnabled === undefined) {
        incoming.twoFactorEnabled = user.twoFactorEnabled;
        incoming.twoFactorEnabledAt = user.twoFactorEnabledAt;
      }
      // Same rollout pattern for profilePhotoUrl — preserve the context's
      // value when the API omits the field entirely so an optimistic patch
      // (after PATCH /users/me) survives the next background refetch. The
      // API value still wins when it's present, including the explicit
      // `null` ("photo cleared").
      if (query.data.profilePhotoUrl === undefined) {
        incoming.profilePhotoUrl = user.profilePhotoUrl;
      }
      // middleName / phoneNumber / contactEmail are part of the unified
      // projection — same preserve-on-undefined treatment until every
      // surface returns them.
      if (query.data.middleName === undefined) {
        incoming.middleName = user.middleName;
      }
      if (
        query.data.phoneNumber === undefined &&
        query.data.phone === undefined
      ) {
        incoming.phoneNumber = user.phoneNumber;
      }
      if (query.data.contactEmail === undefined) {
        incoming.contactEmail = user.contactEmail;
      }
    }

    updateUser(incoming);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data]);

  return query;
};
