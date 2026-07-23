"use client";

import { useQuery } from "@tanstack/react-query";

import { adminGlobalRoutes } from "../../api";
import {
  GlobalOverview,
  NetworkTrendPoint,
  NetworkWarehouseItem,
  NetworkWarehouseListParams,
  SystemActivityItem,
  SystemActivityParams,
  TenantDistributionItem,
} from "../../api/types/admin-global";
import { Paginated } from "../../api/types/common";
import { useAuth } from "../../contexts/auth-context";

export const OVERVIEW_KEY = ["admin", "overview"] as const;
export const trendKey = (days: number) =>
  [...OVERVIEW_KEY, "trend", days] as const;
export const DISTRIBUTION_KEY = [...OVERVIEW_KEY, "distribution"] as const;
export const networkWarehousesKey = (params?: NetworkWarehouseListParams) =>
  ["admin", "network", "warehouses", params ?? {}] as const;
export const activityKey = (params?: SystemActivityParams) =>
  ["admin", "activity", params ?? {}] as const;

export const useGlobalOverview = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<GlobalOverview>({
    queryKey: OVERVIEW_KEY,
    queryFn: async () => {
      const { data } = await adminGlobalRoutes.overview();
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};

export const useNetworkTrend = (days = 30) => {
  const { isAuthenticated } = useAuth();

  return useQuery<NetworkTrendPoint[]>({
    queryKey: trendKey(days),
    queryFn: async () => {
      const { data } = await adminGlobalRoutes.trend(days);
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};

export const useTenantDistribution = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<TenantDistributionItem[]>({
    queryKey: DISTRIBUTION_KEY,
    queryFn: async () => {
      const { data } = await adminGlobalRoutes.distribution();
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};

export const useNetworkWarehouses = (params?: NetworkWarehouseListParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<Paginated<NetworkWarehouseItem>>({
    queryKey: networkWarehousesKey(params),
    queryFn: async () => {
      const { data } = await adminGlobalRoutes.networkWarehouses(params);
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};

export const useSystemActivity = (params?: SystemActivityParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<Paginated<SystemActivityItem>>({
    queryKey: activityKey(params),
    queryFn: async () => {
      const { data } = await adminGlobalRoutes.activity(params);
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
