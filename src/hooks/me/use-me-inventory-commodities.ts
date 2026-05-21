"use client";

import { useQuery } from "@tanstack/react-query";

import { meRoutes } from "../../api";
import { MeInventoryCommodity } from "../../api/types/me";
import { useAuth } from "../../contexts/auth-context";

export const meInventoryCommoditiesKey = (warehouseId: string | null | undefined) =>
  ["me", "inventory", "commodities", warehouseId ?? null] as const;

export const useMeInventoryCommodities = (
  warehouseId: string | null | undefined
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<MeInventoryCommodity[]>({
    queryKey: meInventoryCommoditiesKey(warehouseId),
    queryFn: async () => {
      const { data } = await meRoutes.inventoryCommodities(
        warehouseId as string
      );
      return data.responseData ?? [];
    },
    enabled: isAuthenticated && Boolean(warehouseId),
    staleTime: 30_000,
  });
};
