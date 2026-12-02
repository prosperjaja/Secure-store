"use client";

import { useQuery } from "@tanstack/react-query";

import { gradingRoutes } from "../../api";
import { GradingCommodity } from "../../api/types/grading";
import { useAuth } from "../../contexts/auth-context";

export const GRADING_COMMODITIES_KEY = ["grading", "commodities"] as const;

export const useGradingCommodities = (options?: { enabled?: boolean }) => {
  const { isAuthenticated } = useAuth();

  return useQuery<GradingCommodity[]>({
    queryKey: GRADING_COMMODITIES_KEY,
    queryFn: async () => {
      const { data } = await gradingRoutes.listCommodities();
      const raw = data.responseData;
      if (Array.isArray(raw)) return raw;
      // Be defensive: some endpoints wrap in { items: [...] }
      const obj = (raw ?? {}) as { items?: GradingCommodity[] };
      return Array.isArray(obj.items) ? obj.items : [];
    },
    enabled: isAuthenticated && (options?.enabled ?? true),
    staleTime: 30_000,
  });
};
