"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { WmCommodityStats } from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmCommodityStatsKey = ["wm", "commodity-stats"] as const;

export const useWmCommodityStats = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmCommodityStats>({
    queryKey: wmCommodityStatsKey,
    queryFn: async () => {
      const { data } = await wmRoutes.commodityStats();
      return data.responseData ?? {};
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
};
