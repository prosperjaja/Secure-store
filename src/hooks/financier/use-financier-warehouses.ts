"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { financierRoutes } from "../../api";
import {
  AvailableWarehouse,
  OnboardWarehousePayload,
  WarehouseLink,
  WarehouseLinkStatus,
} from "../../api/types/collateral";
import { Paginated } from "../../api/types/common";
import { useAuth } from "../../contexts/auth-context";
import { notifyError, notifySuccess } from "../../lib/notifications";

export type FinancierWarehousesParams = {
  status?: WarehouseLinkStatus;
  page?: number;
  limit?: number;
};

export const financierWarehousesKey = (params?: FinancierWarehousesParams) =>
  ["financier", "warehouses", "list", params ?? {}] as const;

export const availableWarehousesKey = [
  "financier",
  "warehouses",
  "available",
] as const;

export const useFinancierWarehouses = (params?: FinancierWarehousesParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<Paginated<WarehouseLink>>({
    queryKey: financierWarehousesKey(params),
    queryFn: async () => {
      const { data } = await financierRoutes.warehouses(params);
      return data.responseData;
    },
    enabled: isAuthenticated,
    placeholderData: keepPreviousData,
  });
};

export const useAvailableWarehouses = (enabled = true) => {
  const { isAuthenticated } = useAuth();

  return useQuery<AvailableWarehouse[]>({
    queryKey: availableWarehousesKey,
    queryFn: async () => {
      const { data } = await financierRoutes.availableWarehouses();
      return data.responseData;
    },
    enabled: isAuthenticated && enabled,
  });
};

export const useOnboardWarehouse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      warehouseId,
      ...payload
    }: OnboardWarehousePayload & { warehouseId: string }) => {
      const { data } = await financierRoutes.onboardWarehouse(
        warehouseId,
        payload,
      );
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess(
        "Onboarding submitted — the tenant admin will review your agreement.",
        "Onboarding submitted",
      );
      queryClient.invalidateQueries({ queryKey: ["financier", "warehouses"] });
    },
    onError: (error) => notifyError(error, "Could not submit onboarding"),
  });
};

export const useOffboardWarehouse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (linkId: string) => {
      const { data } = await financierRoutes.offboardWarehouse(linkId);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess("Warehouse offboarded.", "Warehouse updated");
      queryClient.invalidateQueries({ queryKey: ["financier", "warehouses"] });
    },
    onError: (error) => notifyError(error, "Could not offboard warehouse"),
  });
};
