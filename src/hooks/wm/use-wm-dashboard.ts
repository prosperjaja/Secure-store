"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { WmDashboard } from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmDashboardKey = ["wm", "dashboard"] as const;

export const useWmDashboard = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmDashboard>({
    queryKey: wmDashboardKey,
    queryFn: async () => {
      const { data } = await wmRoutes.dashboard();
      return data.responseData ?? {};
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
};
