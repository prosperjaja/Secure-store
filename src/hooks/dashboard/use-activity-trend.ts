"use client";

import { useQuery } from "@tanstack/react-query";
import { dashboardRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";
import { ActivityTrendRange } from "../../api/types/dashboard";

export const activityTrendKey = (range: ActivityTrendRange) =>
  ["dashboard", "activity-trend", range] as const;

export const useActivityTrend = (range: ActivityTrendRange = "1Y") => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: activityTrendKey(range),
    queryFn: async () => {
      const { data } = await dashboardRoutes.activityTrend({ range });
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
