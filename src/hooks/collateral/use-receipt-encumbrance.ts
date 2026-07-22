"use client";

import { useQuery } from "@tanstack/react-query";

import { collateralRoutes } from "../../api";
import { ReceiptEncumbranceDetail } from "../../api/types/collateral";
import { useAuth } from "../../contexts/auth-context";

export const receiptEncumbranceKey = (receiptId: string) =>
  ["receipts", "encumbrance", receiptId] as const;

/** Available / pledge-pending / liened breakdown for one of my receipts. */
export const useReceiptEncumbrance = (receiptId?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<ReceiptEncumbranceDetail>({
    queryKey: receiptEncumbranceKey(receiptId ?? ""),
    queryFn: async () => {
      const { data } = await collateralRoutes.receiptEncumbrance(
        receiptId as string,
      );
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(receiptId),
  });
};
