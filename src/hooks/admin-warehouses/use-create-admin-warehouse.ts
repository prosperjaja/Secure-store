"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { adminWarehouseRoutes } from "../../api";
import { CreateAdminWarehousePayload } from "../../api/types/admin-warehouses";
import { notifyError, notifySuccess } from "../../lib/notifications";

export const useCreateAdminWarehouse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateAdminWarehousePayload) => {
      const { data } = await adminWarehouseRoutes.create(payload);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "warehouses"] });
      notifySuccess(data, "Warehouse created");
    },
    onError: (error) => notifyError(error, "Could not create warehouse"),
  });
};
