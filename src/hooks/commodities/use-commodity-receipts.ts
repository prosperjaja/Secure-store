"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { commodityRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";
import { CommodityReceiptsParams } from "../../api/types/commodities";
import { NormalisedReceiptList } from "../../api/types/receipts";

export const commodityReceiptsKey = (
  id: string | null | undefined,
  params?: CommodityReceiptsParams
) => ["commodities", "receipts", id ?? null, params ?? {}] as const;

export const useCommodityReceipts = (
  id: string | null | undefined,
  params?: CommodityReceiptsParams
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<NormalisedReceiptList>({
    queryKey: commodityReceiptsKey(id, params),
    queryFn: async () => {
      const { data } = await commodityRoutes.receipts(id!, params);
      const raw = data.responseData as unknown;
      if (Array.isArray(raw)) {
        return { items: raw } as NormalisedReceiptList;
      }
      const obj = (raw ?? {}) as {
        data?: unknown;
        items?: unknown;
        meta?: unknown;
        pagination?: unknown;
      };
      const items = Array.isArray(obj.data)
        ? (obj.data as NormalisedReceiptList["items"])
        : Array.isArray(obj.items)
        ? (obj.items as NormalisedReceiptList["items"])
        : [];
      const pagination = (obj.meta ??
        obj.pagination ??
        undefined) as NormalisedReceiptList["pagination"];
      return { items, pagination };
    },
    enabled: isAuthenticated && !!id,
    placeholderData: keepPreviousData,
  });
};
