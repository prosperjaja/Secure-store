"use client";

import { useQuery } from "@tanstack/react-query";
import { authRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";
import { normalizeUser } from "../../contexts/auth-context";
import { useEffect } from "react";

export const ME_QUERY_KEY = ["auth", "me"] as const;

/**
 * Pulls the current user profile from /auth/me and syncs it into the
 * auth context so the UI always has the latest firstName / lastName /
 * role. Runs whenever we have a token.
 */
export const useMe = () => {
  const { isAuthenticated, updateUser } = useAuth();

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
    if (query.data) {
      updateUser(normalizeUser(query.data));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data]);

  return query;
};
