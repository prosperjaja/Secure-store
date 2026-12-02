"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { adminWarehouseRoutes } from "../../api";
import { CreateAdminWarehousePayload } from "../../api/types/admin-warehouses";
import { notifySuccess } from "../../lib/notifications";
import { notifyRosterError } from "../../lib/roster";

export const useCreateAdminWarehouse = (options?: {
  /** Names managers refused with `INVALID_MANAGER_IDS`. */
  nameOf?: (managerId: string) => string | null | undefined;
}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateAdminWarehousePayload) => {
      const { data } = await adminWarehouseRoutes.create(payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "warehouses"] });
      // Assigned managers now list this warehouse too.
      queryClient.invalidateQueries({ queryKey: ["admin", "managers"] });
      notifySuccess(
        "Set up its desk sign-in under Warehouse credentials on the warehouse page.",
        "Warehouse created"
      );
    },
    onError: (error) =>
      notifyRosterError(error, "Could not create warehouse", options?.nameOf),
  });
};
