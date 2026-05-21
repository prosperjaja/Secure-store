"use client";

import { useQuery } from "@tanstack/react-query";

import { referenceRoutes } from "../../api";
import { RefBank, RefBanksMeta } from "../../api/types/reference";
import { useAuth } from "../../contexts/auth-context";

export const referenceBanksKey = ["reference", "banks"] as const;

/**
 * Nigerian banks list. Backend proxies Paystack with a 24h server-side
 * cache; if Paystack is unset or fails it falls back to the checked-in
 * static list. `meta.source` distinguishes the two so the UI can flag the
 * fallback case if it ever matters.
 */
export const useBanks = () => {
  const { isAuthenticated } = useAuth();
  return useQuery<{ banks: RefBank[]; meta?: RefBanksMeta }>({
    queryKey: referenceBanksKey,
    queryFn: async () => {
      const { data } = await referenceRoutes.banks();
      return {
        banks: data.responseData?.data ?? [],
        meta: data.responseData?.meta,
      };
    },
    enabled: isAuthenticated,
    staleTime: 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  });
};
