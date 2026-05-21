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
export const useMe = () => {
  const { isAuthenticated, updateUser, user } = useAuth();

  const query = useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: async () => {
      const { data } = await authRoutes.me();
      return data.responseData;
    },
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
      if (user.role && user.roles?.includes(user.role)) {
        incoming.role = user.role;
      }
    }

    updateUser(incoming);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data]);

  return query;
};
