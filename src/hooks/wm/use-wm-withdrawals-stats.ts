"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { WmWithdrawalStats } from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmWithdrawalsStatsKey = ["wm", "withdrawals", "stats"] as const;

export const useWmWithdrawalsStats = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmWithdrawalStats>({
    queryKey: wmWithdrawalsStatsKey,
    queryFn: async () => {
      const { data } = await wmRoutes.withdrawalsStats();
      return data.responseData ?? {};
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
};
