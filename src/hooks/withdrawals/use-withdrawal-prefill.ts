"use client";

import { useQuery } from "@tanstack/react-query";
import { withdrawalRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";

export const withdrawalPrefillKey = (id: string | null | undefined) =>
  ["withdrawals", "prefill", id ?? null] as const;

/**
 * Prefill for the withdrawal form. The backend has no WM on-behalf variant,
 * so when `onBehalfClientId` is provided we skip the fetch and let the form
 * fall back to defaults.
 */
export const useWithdrawalPrefill = (
  receiptId: string | null | undefined,
  onBehalfClientId?: string
) => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: withdrawalPrefillKey(receiptId),
    queryFn: async () => {
      const { data } = await withdrawalRoutes.prefill(receiptId!);
      return data.responseData;
    },
    enabled: isAuthenticated && !!receiptId && !onBehalfClientId,
  });
};
