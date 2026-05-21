"use client";

import { useQuery } from "@tanstack/react-query";

import { adminReceiptRoutes } from "../../api";
import {
  AdminReceipt,
  AdminReceiptListMeta,
  AdminReceiptListParams,
  AdminReceiptListResponse,
  AdminReceiptListStats,
} from "../../api/types/admin-receipts";
import { useAuth } from "../../contexts/auth-context";

export const adminReceiptsKey = (params?: AdminReceiptListParams) =>
  ["admin", "receipts", params ?? {}] as const;

interface NormalisedList {
  items: AdminReceipt[];
  meta?: AdminReceiptListMeta;
  stats?: AdminReceiptListStats;
}

export const useAdminReceipts = (params?: AdminReceiptListParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<NormalisedList>({
    queryKey: adminReceiptsKey(params),
    queryFn: async () => {
      const { data } = await adminReceiptRoutes.list(params);
      const raw = data.responseData as
        | AdminReceiptListResponse
        | AdminReceipt[]
        | undefined;

      if (Array.isArray(raw)) return { items: raw };
      return {
        items: Array.isArray(raw?.data) ? raw!.data : [],
        meta: raw?.meta,
        stats: raw?.stats,
      };
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
};
