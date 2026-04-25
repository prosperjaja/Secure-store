"use client";

import { useQuery } from "@tanstack/react-query";
import { dashboardRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";
import { CommodityBreakdownPeriod } from "../../api/types/dashboard";

export const commodityBreakdownKey = (period?: CommodityBreakdownPeriod) =>
  ["dashboard", "commodity-breakdown", period ?? "default"] as const;

export const useCommodityBreakdown = (period?: CommodityBreakdownPeriod) => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: commodityBreakdownKey(period),
    queryFn: async () => {
      const { data } = await dashboardRoutes.commodityBreakdown({ period });
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
