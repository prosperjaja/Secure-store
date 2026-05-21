"use client";

import { useQuery } from "@tanstack/react-query";

import { meRoutes } from "../../api";
import {
  MeActivityTrendRange,
  MeActivityTrendResponse,
} from "../../api/types/me";
import { useAuth } from "../../contexts/auth-context";

export const meActivityTrendKey = (range: MeActivityTrendRange) =>
  ["me", "activity-trend", range] as const;

export const useMeActivityTrend = (range: MeActivityTrendRange = "1y") => {
  const { isAuthenticated } = useAuth();

  return useQuery<MeActivityTrendResponse>({
    queryKey: meActivityTrendKey(range),
    queryFn: async () => {
      const { data } = await meRoutes.activityTrend({ range });
      return (
        data.responseData ?? {
          range,
          granularity: range === "7d" || range === "1m" ? "day" : "month",
          total: 0,
          series: [],
        }
      );
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
};
