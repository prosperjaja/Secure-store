"use client";

import { useQuery } from "@tanstack/react-query";

import { meRoutes } from "../../api";
import { MeDashboard } from "../../api/types/me";
import { useAuth } from "../../contexts/auth-context";

export const meDashboardKey = ["me", "dashboard"] as const;

export const useMeDashboard = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<MeDashboard>({
    queryKey: meDashboardKey,
    queryFn: async () => {
      const { data } = await meRoutes.dashboard();
      return data.responseData ?? {};
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
};
