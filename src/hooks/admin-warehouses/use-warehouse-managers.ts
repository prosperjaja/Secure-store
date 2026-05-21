"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { adminWarehouseRoutes } from "../../api";
import {
  AssignWarehouseManagersPayload,
  WarehouseManagerAssignment,
  WarehouseManagerRef,
} from "../../api/types/admin-warehouses";
import { useAuth } from "../../contexts/auth-context";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { adminWarehouseDetailKey } from "./use-admin-warehouse";

export const warehouseManagersKey = (id?: string | null) =>
  ["admin", "warehouse", id ?? "", "managers"] as const;

/**
 * The endpoint may return either bare manager refs or assignment join-table
 * rows that nest the manager. Flatten to manager refs so the UI works with a
 * single shape.
 */
const flattenManagerItem = (
  item: WarehouseManagerRef | WarehouseManagerAssignment
): WarehouseManagerRef | null => {
  if (!item || typeof item !== "object") return null;
  const asAssignment = item as WarehouseManagerAssignment;
  if (asAssignment.manager && typeof asAssignment.manager === "object") {
    return asAssignment.manager;
  }
  const asRef = item as WarehouseManagerRef;
  if (asRef.id) return asRef;
  return null;
};

export const useWarehouseManagers = (id?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<WarehouseManagerRef[]>({
    queryKey: warehouseManagersKey(id),
    queryFn: async () => {
      const { data } = await adminWarehouseRoutes.managers(id as string);
      const raw = data.responseData;
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray((raw as { data?: unknown })?.data)
        ? ((raw as { data: unknown[] }).data as (
            | WarehouseManagerRef
            | WarehouseManagerAssignment
          )[])
        : [];
      return list
        .map(flattenManagerItem)
        .filter((m): m is WarehouseManagerRef => m !== null);
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 30_000,
  });
};

export const useAssignWarehouseManagers = (warehouseId?: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: AssignWarehouseManagersPayload) => {
      const { data } = await adminWarehouseRoutes.assignManagers(
        warehouseId as string,
        payload
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: warehouseManagersKey(warehouseId),
      });
      queryClient.invalidateQueries({
        queryKey: adminWarehouseDetailKey(warehouseId),
      });
      queryClient.invalidateQueries({ queryKey: ["admin", "warehouses"] });
      // A warehouse assignment shows up in the manager's warehouse list too.
      queryClient.invalidateQueries({ queryKey: ["admin", "managers"] });
      notifySuccess(data, "Managers assigned");
    },
    onError: (error) => notifyError(error, "Could not assign managers"),
  });
};
