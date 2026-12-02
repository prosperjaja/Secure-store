"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { WmClientKyc } from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmClientKycKey = (id?: string | null) =>
  ["wm", "client-kyc", id ?? ""] as const;

/**
 * A client's identifiers in full, for the edit form: the detail masks them
 * (B-12). Every read is audited, so it's read once while the form is open
 * and dropped from the cache when it closes.
 */
export const useWmClientKyc = (id?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmClientKyc>({
    queryKey: wmClientKycKey(id),
    queryFn: async () => {
      const { data } = await wmRoutes.getClientKyc(id as string);
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: Infinity,
    gcTime: 0,
  });
};
