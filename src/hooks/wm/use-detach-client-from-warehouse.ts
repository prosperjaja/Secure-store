"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";

/**
 * Soft-detach a client from a specific warehouse. The attachment row
 * stays for audit; the client stops appearing in this warehouse's list
 * but their historical receipts remain queryable.
 */
export const useDetachClientFromWarehouse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      warehouseId,
      clientId,
      reason,
    }: {
      warehouseId: string;
      clientId: string;
      reason?: string;
    }) => {
      const { data } = await wmRoutes.detachClientFromWarehouse(
        warehouseId,
        clientId,
        reason,
      );
      return data.responseData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wm", "clients"] });
      queryClient.invalidateQueries({ queryKey: ["wm", "warehouses"] });
      notifySuccess(
        "Client no longer appears in this warehouse's list.",
        "Client detached"
      );
    },
    onError: (error) => notifyError(error, "Could not detach client"),
  });
};
