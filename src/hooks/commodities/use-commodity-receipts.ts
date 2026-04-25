"use client";

import { useQuery } from "@tanstack/react-query";
import { commodityRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";
import { CommodityReceiptsParams } from "../../api/types/commodities";

export const commodityReceiptsKey = (
  id: string | null | undefined,
  params?: CommodityReceiptsParams
) => ["commodities", "receipts", id ?? null, params ?? {}] as const;

export const useCommodityReceipts = (
  id: string | null | undefined,
  params?: CommodityReceiptsParams
) => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: commodityReceiptsKey(id, params),
    queryFn: async () => {
      const { data } = await commodityRoutes.receipts(id!, params);
      return data.responseData;
    },
    enabled: isAuthenticated && !!id,
  });
};
