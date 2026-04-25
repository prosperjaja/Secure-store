"use client";

import { useQuery } from "@tanstack/react-query";
import { withdrawalRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";

export const withdrawalPrefillKey = (id: string | null | undefined) =>
  ["withdrawals", "prefill", id ?? null] as const;

export const useWithdrawalPrefill = (receiptId: string | null | undefined) => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: withdrawalPrefillKey(receiptId),
    queryFn: async () => {
      const { data } = await withdrawalRoutes.prefill(receiptId!);
      return data.responseData;
    },
    enabled: isAuthenticated && !!receiptId,
  });
};
