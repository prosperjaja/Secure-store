"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { managerRoutes } from "../../api";
import {
  AssignWarehousesPayload,
  ManagerWarehouseAssignment,
  ManagerWarehouseRef,
} from "../../api/types/managers";
import { useAuth } from "../../contexts/auth-context";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { managerDetailKey } from "./use-manager";

export const managerWarehousesKey = (id?: string | null) =>
  ["admin", "manager", id ?? "", "warehouses"] as const;

/**
 * The endpoint returns assignment records like:
 *   { id, managerId, warehouseId, assignedAt, warehouse: {...} }
 * Flatten each into the underlying warehouse + the assignment metadata so
 * the rest of the UI works with a single shape.
 */
const flattenItem = (
  item: ManagerWarehouseAssignment | ManagerWarehouseRef
): ManagerWarehouseRef | null => {
  if (!item || typeof item !== "object") return null;

  const asAssignment = item as ManagerWarehouseAssignment;
  if (asAssignment.warehouse && typeof asAssignment.warehouse === "object") {
    return {
      ...asAssignment.warehouse,
      assignedAt: asAssignment.assignedAt ?? null,
    };
  }

  const asWarehouse = item as ManagerWarehouseRef;
  if (asWarehouse.id && asWarehouse.name) return asWarehouse;
  return null;
};

export const useManagerWarehouses = (id?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<ManagerWarehouseRef[]>({
    queryKey: managerWarehousesKey(id),
    queryFn: async () => {
      const { data } = await managerRoutes.warehouses(id as string);
      const raw = data.responseData;
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray((raw as { data?: unknown })?.data)
        ? ((raw as { data: unknown[] }).data as ManagerWarehouseAssignment[])
        : [];
      return list
        .map(flattenItem)
        .filter((w): w is ManagerWarehouseRef => w !== null);
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 30_000,
  });
};

export const useAssignManagerWarehouses = (managerId?: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: AssignWarehousesPayload) => {
      const { data } = await managerRoutes.assignWarehouses(
        managerId as string,
        payload
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: managerWarehousesKey(managerId),
      });
      queryClient.invalidateQueries({ queryKey: managerDetailKey(managerId) });
      queryClient.invalidateQueries({ queryKey: ["admin", "managers"] });
      notifySuccess(data, "Warehouses assigned");
    },
    onError: (error) => notifyError(error, "Could not assign warehouses"),
  });
};

export const useUnassignManagerWarehouse = (managerId?: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (warehouseId: string) => {
      const { data } = await managerRoutes.unassignWarehouse(
        managerId as string,
        warehouseId
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: managerWarehousesKey(managerId),
      });
      queryClient.invalidateQueries({ queryKey: managerDetailKey(managerId) });
      queryClient.invalidateQueries({ queryKey: ["admin", "managers"] });
      notifySuccess(data, "Warehouse unassigned");
    },
    onError: (error) => notifyError(error, "Could not unassign warehouse"),
  });
};
