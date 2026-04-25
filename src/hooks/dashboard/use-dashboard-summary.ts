"use client";

import { useQuery } from "@tanstack/react-query";
import { dashboardRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";

export const DASHBOARD_SUMMARY_KEY = ["dashboard", "summary"] as const;

export const useDashboardSummary = () => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: DASHBOARD_SUMMARY_KEY,
    queryFn: async () => {
      const { data } = await dashboardRoutes.summary();
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
