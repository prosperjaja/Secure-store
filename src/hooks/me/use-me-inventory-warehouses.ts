"use client";

import { useQuery } from "@tanstack/react-query";

import { meRoutes } from "../../api";
import { MeInventoryWarehouse } from "../../api/types/me";
import { useAuth } from "../../contexts/auth-context";

export const meInventoryWarehousesKey = ["me", "inventory", "warehouses"] as const;

export const useMeInventoryWarehouses = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<MeInventoryWarehouse[]>({
    queryKey: meInventoryWarehousesKey,
    queryFn: async () => {
      const { data } = await meRoutes.inventoryWarehouses();
      return data.responseData ?? [];
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
};
