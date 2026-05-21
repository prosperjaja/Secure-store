"use client";

import { useQuery } from "@tanstack/react-query";

import { dashboardRoutes } from "../../api";
import { WmDashboard } from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const tenantAdminDashboardKey = ["dashboard", "tenant-admin"] as const;

export const useTenantAdminDashboard = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmDashboard>({
    queryKey: tenantAdminDashboardKey,
    queryFn: async () => {
      const { data } = await dashboardRoutes.adminDashboard();
      return data.responseData ?? {};
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
};
