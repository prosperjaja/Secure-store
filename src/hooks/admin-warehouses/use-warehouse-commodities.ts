"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { adminWarehouseRoutes } from "../../api";
import {
  LinkWarehouseCommodityPayload,
  WarehouseLinkedCommodity,
} from "../../api/types/admin-warehouses";
import { useAuth } from "../../contexts/auth-context";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { adminWarehouseDetailKey } from "./use-admin-warehouse";

export const warehouseCommoditiesKey = (id?: string | null) =>
  ["admin", "warehouse", id ?? "", "commodities"] as const;

/**
 * Authoritative read for "what commodities are linked to this warehouse?"
 * Driven by `GET /admin/warehouses/:id/commodities` — the dedicated
 * single-purpose endpoint the BE owner added so the FE no longer has to
 * dig the list out of the detail wrapper. Returns `[]` when nothing is
 * linked (the BE's empty-state contract).
 */
export const useWarehouseCommodities = (warehouseId?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<WarehouseLinkedCommodity[]>({
    queryKey: warehouseCommoditiesKey(warehouseId),
    queryFn: async () => {
      const { data } = await adminWarehouseRoutes.commodities(
        warehouseId as string
      );
      const raw = data.responseData;
      return Array.isArray(raw) ? raw : [];
    },
    enabled: isAuthenticated && Boolean(warehouseId),
    staleTime: 30_000,
  });
};

export const useLinkWarehouseCommodity = (warehouseId?: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: LinkWarehouseCommodityPayload) => {
      const { data } = await adminWarehouseRoutes.linkCommodity(
        warehouseId as string,
        payload
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: adminWarehouseDetailKey(warehouseId),
      });
      queryClient.invalidateQueries({
        queryKey: warehouseCommoditiesKey(warehouseId),
      });
      queryClient.invalidateQueries({ queryKey: ["admin", "warehouses"] });
      notifySuccess(data, "Commodity linked");
    },
    onError: (error) => notifyError(error, "Could not link commodity"),
  });
};

export const useUnlinkWarehouseCommodity = (warehouseId?: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (commodityId: string) => {
      const { data } = await adminWarehouseRoutes.unlinkCommodity(
        warehouseId as string,
        commodityId
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: adminWarehouseDetailKey(warehouseId),
      });
      queryClient.invalidateQueries({
        queryKey: warehouseCommoditiesKey(warehouseId),
      });
      queryClient.invalidateQueries({ queryKey: ["admin", "warehouses"] });
      notifySuccess(data, "Commodity unlinked");
    },
    onError: (error) => notifyError(error, "Could not unlink commodity"),
  });
};
