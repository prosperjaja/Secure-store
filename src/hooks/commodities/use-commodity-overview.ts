"use client";

import { useQuery } from "@tanstack/react-query";
import { commodityRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";

export const commodityOverviewKey = (id: string | null | undefined) =>
  ["commodities", "overview", id ?? null] as const;

export const useCommodityOverview = (id: string | null | undefined) => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: commodityOverviewKey(id),
    queryFn: async () => {
      const { data } = await commodityRoutes.overview(id!);
      return data.responseData;
    },
    enabled: isAuthenticated && !!id,
  });
};
