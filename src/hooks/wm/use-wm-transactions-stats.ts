"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { WmTransactionStats } from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmTransactionsStatsKey = ["wm", "transactions", "stats"] as const;

export const useWmTransactionsStats = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmTransactionStats>({
    queryKey: wmTransactionsStatsKey,
    queryFn: async () => {
      const { data } = await wmRoutes.transactionsStats();
      return data.responseData ?? {};
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
};
