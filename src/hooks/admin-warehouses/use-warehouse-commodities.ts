"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { adminWarehouseRoutes } from "../../api";
import { LinkWarehouseCommodityPayload } from "../../api/types/admin-warehouses";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { adminWarehouseDetailKey } from "./use-admin-warehouse";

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
      queryClient.invalidateQueries({ queryKey: ["admin", "warehouses"] });
      notifySuccess(data, "Commodity unlinked");
    },
    onError: (error) => notifyError(error, "Could not unlink commodity"),
  });
};
