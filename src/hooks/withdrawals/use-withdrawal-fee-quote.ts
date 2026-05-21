"use client";

import { useQuery } from "@tanstack/react-query";

import { withdrawalRoutes } from "../../api";
import { WithdrawalFeeQuoteResponse } from "../../api/types/withdrawals";
import { useAuth } from "../../contexts/auth-context";

export const withdrawalFeeQuoteKey = (id: string | null | undefined) =>
  ["withdrawals", id ?? null, "fee-quote"] as const;

/**
 * Live storage-fee quote for a withdrawal. Client-scoped on the backend, so
 * the same hook works for the client and for the WM (when the WM has access
 * to the withdrawal). The quote refreshes every minute while the modal is
 * open so the projected accrual stays current.
 */
export const useWithdrawalFeeQuote = (id: string | null | undefined) => {
  const { isAuthenticated } = useAuth();

  return useQuery<WithdrawalFeeQuoteResponse>({
    queryKey: withdrawalFeeQuoteKey(id),
    queryFn: async () => {
      const { data } = await withdrawalRoutes.feeQuote(id!);
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
};
