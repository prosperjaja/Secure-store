"use client";

import { useQuery } from "@tanstack/react-query";
import { withdrawalRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";

export const withdrawalPrefillKey = (id: string | null | undefined) =>
  ["withdrawals", "prefill", id ?? null] as const;

/**
 * Prefill for the withdrawal form. The endpoint is keyed on the receipt id
 * and authorises against the caller's JWT — so it works for both
 * client-self and WM-on-behalf without a dedicated variant. The
 * `onBehalfClientId` parameter is accepted for symmetry with the other
 * withdrawal hooks but doesn't affect routing.
 *
 * `retry: false` keeps the form responsive when the BE doesn't yet have a
 * row to prefill against — the caller is expected to fall back to the
 * EligibleReceipt fields it already has in hand.
 */
export const useWithdrawalPrefill = (
  receiptId: string | null | undefined,
  // Intentionally unused — kept for call-site compatibility with the
  // other withdrawal hooks that DO need the client id.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _onBehalfClientId?: string,
) => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: withdrawalPrefillKey(receiptId),
    queryFn: async () => {
      const { data } = await withdrawalRoutes.prefill(receiptId!);
      return data.responseData;
    },
    enabled: isAuthenticated && !!receiptId,
    retry: false,
  });
};
