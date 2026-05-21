"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { WmWarehouse } from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmWarehousesKey = ["wm", "warehouses"] as const;

export const useWmWarehouses = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmWarehouse[]>({
    queryKey: wmWarehousesKey,
    queryFn: async () => {
      const { data } = await wmRoutes.warehouses();
      const raw = data.responseData as
        | WmWarehouse[]
        | { data: WmWarehouse[] }
        | undefined;
      if (Array.isArray(raw)) return raw;
      return Array.isArray(raw?.data) ? raw!.data : [];
    },
    enabled: isAuthenticated,
    staleTime: 60_000,
  });
};
