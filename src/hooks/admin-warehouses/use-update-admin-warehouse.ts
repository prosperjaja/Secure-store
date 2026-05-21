"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { adminWarehouseRoutes } from "../../api";
import { UpdateAdminWarehousePayload } from "../../api/types/admin-warehouses";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { adminWarehouseDetailKey } from "./use-admin-warehouse";

export const useUpdateAdminWarehouse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateAdminWarehousePayload;
    }) => {
      const { data } = await adminWarehouseRoutes.update(id, payload);
      return data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "warehouses"] });
      queryClient.invalidateQueries({
        queryKey: adminWarehouseDetailKey(variables.id),
      });
      notifySuccess(data, "Warehouse updated");
    },
    onError: (error) => notifyError(error, "Could not update warehouse"),
  });
};
