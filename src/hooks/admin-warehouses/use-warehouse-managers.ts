"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { adminWarehouseRoutes, managerRoutes } from "../../api";
import {
  AssignWarehouseManagersPayload,
  WarehouseManagerAssignment,
  WarehouseManagerRef,
} from "../../api/types/admin-warehouses";
import { useAuth } from "../../contexts/auth-context";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { DESK_PASSWORD_NOTE, notifyRosterError } from "../../lib/roster";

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

/** A roster change touches the warehouse (detail, managers, desk password
 *  state) and the managers on both sides. */
const useInvalidateRoster = (warehouseId?: string | null) => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({
      queryKey: warehouseManagersKey(warehouseId),
    });
    queryClient.invalidateQueries({
      queryKey: adminWarehouseDetailKey(warehouseId),
    });
    queryClient.invalidateQueries({ queryKey: ["admin", "warehouses"] });
    // Each manager's own warehouse list, and the managers table.
    queryClient.invalidateQueries({ queryKey: ["admin", "manager"] });
    queryClient.invalidateQueries({ queryKey: ["admin", "managers"] });
  };
};

export const useAssignWarehouseManagers = (
  warehouseId?: string | null,
  options?: { nameOf?: (managerId: string) => string | null | undefined }
) => {
  const invalidate = useInvalidateRoster(warehouseId);

  return useMutation({
    mutationFn: async (payload: AssignWarehouseManagersPayload) => {
      const { data } = await adminWarehouseRoutes.assignManagers(
        warehouseId as string,
        payload
      );
      return data;
    },
    onSuccess: () => {
      invalidate();
      notifySuccess(DESK_PASSWORD_NOTE, "Managers assigned");
    },
    onError: (error) =>
      notifyRosterError(error, "Could not assign managers", options?.nameOf),
  });
};

/** Takes one manager off this warehouse's roster
 *  (`DELETE /admin/managers/:managerId/warehouses/:warehouseId`). */
export const useRemoveWarehouseManager = (warehouseId?: string | null) => {
  const invalidate = useInvalidateRoster(warehouseId);

  return useMutation({
    mutationFn: async (managerId: string) => {
      const { data } = await managerRoutes.unassignWarehouse(
        managerId,
        warehouseId as string
      );
      return data;
    },
    onSuccess: () => {
      invalidate();
      notifySuccess(DESK_PASSWORD_NOTE, "Manager removed");
    },
    onError: (error) => notifyError(error, "Could not remove manager"),
  });
};
