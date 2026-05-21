"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import {
  WmCommodity,
  WmCommodityListResponse,
} from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmCommoditiesKey = ["wm", "commodities"] as const;

export const useWmCommodities = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmCommodity[]>({
    queryKey: wmCommoditiesKey,
    queryFn: async () => {
      const { data } = await wmRoutes.commodities();
      const raw = data.responseData as
        | WmCommodityListResponse
        | WmCommodity[]
        | undefined;
      if (Array.isArray(raw)) return raw;
      return Array.isArray(raw?.data) ? raw!.data : [];
    },
    enabled: isAuthenticated,
    staleTime: 60_000,
  });
};
