"use client";

import { useQuery } from "@tanstack/react-query";

import { financierRoutes } from "../../api";
import { FinancierDashboardSummary } from "../../api/types/collateral";
import { useAuth } from "../../contexts/auth-context";

export const financierDashboardKey = ["financier", "dashboard"] as const;

export const useFinancierDashboard = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<FinancierDashboardSummary>({
    queryKey: financierDashboardKey,
    queryFn: async () => {
      const { data } = await financierRoutes.dashboard();
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
