"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { WmCommodityDetail } from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmCommodityDetailKey = (id?: string | null) =>
  ["wm", "commodity", id ?? ""] as const;

export const useWmCommodityDetail = (id?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmCommodityDetail>({
    queryKey: wmCommodityDetailKey(id),
    queryFn: async () => {
      const { data } = await wmRoutes.commodityDetail(id as string);
      return data.responseData ?? ({} as WmCommodityDetail);
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 30_000,
  });
};
