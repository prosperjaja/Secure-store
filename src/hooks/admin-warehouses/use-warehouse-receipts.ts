"use client";

import { useQuery } from "@tanstack/react-query";

import { adminWarehouseRoutes } from "../../api";
import {
  AdminWarehouseMeta,
  AdminWarehouseReceipt,
  AdminWarehouseReceiptsParams,
  AdminWarehouseReceiptsResponse,
} from "../../api/types/admin-warehouses";
import { useAuth } from "../../contexts/auth-context";

export const warehouseReceiptsKey = (
  id?: string | null,
  params?: AdminWarehouseReceiptsParams
) => ["admin", "warehouse", id ?? "", "receipts", params ?? {}] as const;

interface NormalisedList {
  items: AdminWarehouseReceipt[];
  meta?: AdminWarehouseMeta;
}

export const useWarehouseReceipts = (
  id?: string | null,
  params?: AdminWarehouseReceiptsParams
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<NormalisedList>({
    queryKey: warehouseReceiptsKey(id, params),
    queryFn: async () => {
      const { data } = await adminWarehouseRoutes.receipts(
        id as string,
        params
      );
      const raw = data.responseData as
        | AdminWarehouseReceiptsResponse
        | AdminWarehouseReceipt[]
        | undefined;

      if (Array.isArray(raw)) return { items: raw };
      return {
        items: Array.isArray(raw?.data) ? raw!.data : [],
        meta: raw?.meta,
      };
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 30_000,
  });
};
