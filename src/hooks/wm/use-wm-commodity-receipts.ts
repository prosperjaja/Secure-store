"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import {
  WmCommodityReceipt,
  WmCommodityReceiptsParams,
  WmCommodityReceiptsResponse,
} from "../../api/types/wm";
import { ManagerListMeta } from "../../api/types/managers";
import { useAuth } from "../../contexts/auth-context";

export const wmCommodityReceiptsKey = (
  params?: WmCommodityReceiptsParams
) => ["wm", "commodity-receipts", params ?? {}] as const;

interface NormalisedList {
  items: WmCommodityReceipt[];
  meta?: ManagerListMeta;
}

export const useWmCommodityReceipts = (
  params?: WmCommodityReceiptsParams
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<NormalisedList>({
    queryKey: wmCommodityReceiptsKey(params),
    queryFn: async () => {
      const { data } = await wmRoutes.commodityReceipts(params);
      const raw = data.responseData as
        | WmCommodityReceiptsResponse
        | WmCommodityReceipt[]
        | undefined;

      if (Array.isArray(raw)) return { items: raw };
      return {
        items: Array.isArray(raw?.data) ? raw!.data : [],
        meta: raw?.meta,
      };
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
};
