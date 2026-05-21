"use client";

import { useQuery } from "@tanstack/react-query";

import { adminWarehouseRoutes } from "../../api";
import {
  AdminWarehouse,
  AdminWarehouseListParams,
  AdminWarehouseListResponse,
  AdminWarehouseMeta,
  AdminWarehouseStats,
} from "../../api/types/admin-warehouses";
import { useAuth } from "../../contexts/auth-context";

export const adminWarehousesKey = (params?: AdminWarehouseListParams) =>
  ["admin", "warehouses", params ?? {}] as const;

interface NormalisedList {
  items: AdminWarehouse[];
  meta?: AdminWarehouseMeta;
  stats?: AdminWarehouseStats;
}

export const useAdminWarehouses = (
  params?: AdminWarehouseListParams,
  options?: { enabled?: boolean }
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<NormalisedList>({
    queryKey: adminWarehousesKey(params),
    queryFn: async () => {
      const { data } = await adminWarehouseRoutes.list(params);
      const raw = data.responseData as
        | AdminWarehouseListResponse
        | AdminWarehouse[]
        | undefined;

      if (Array.isArray(raw)) {
        return { items: raw };
      }

      return {
        items: Array.isArray(raw?.data) ? raw!.data : [],
        meta: raw?.meta,
        stats: raw?.stats,
      };
    },
    enabled: isAuthenticated && (options?.enabled ?? true),
    staleTime: 30_000,
  });
};
