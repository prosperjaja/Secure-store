"use client";

import { useQuery } from "@tanstack/react-query";

import { collateralRoutes } from "../../api";
import { ReceiptValuation } from "../../api/types/collateral";
import { useAuth } from "../../contexts/auth-context";

export const receiptValuationKey = (receiptId: string) =>
  ["receipts", "valuation", receiptId] as const;

/**
 * Current market price for a receipt's commodity. Degrades silently — a
 * missing price or an unimplemented endpoint just hides market-worth UI,
 * so no retries and no error toasts.
 */
export const useReceiptValuation = (receiptId?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<ReceiptValuation>({
    queryKey: receiptValuationKey(receiptId ?? ""),
    queryFn: async () => {
      const { data } = await collateralRoutes.receiptValuation(
        receiptId as string,
      );
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(receiptId),
    retry: false,
  });
};
