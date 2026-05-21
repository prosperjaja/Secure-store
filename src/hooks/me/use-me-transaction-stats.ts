"use client";

import { useQuery } from "@tanstack/react-query";

import { meRoutes } from "../../api";
import { MeTransactionStats } from "../../api/types/me";
import { useAuth } from "../../contexts/auth-context";

export const meTransactionStatsKey = ["me", "transactions", "stats"] as const;

const EMPTY: MeTransactionStats = {
  totalTransactions: 0,
  withdrawals: 0,
  deposits: 0,
  pledges: 0,
  dispatches: 0,
};

export const useMeTransactionStats = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<MeTransactionStats>({
    queryKey: meTransactionStatsKey,
    queryFn: async () => {
      const { data } = await meRoutes.transactionStats();
      return data.responseData ?? EMPTY;
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
};
