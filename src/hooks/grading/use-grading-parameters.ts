"use client";

import { useQuery } from "@tanstack/react-query";

import { gradingRoutes } from "../../api";
import { GradingParameter } from "../../api/types/grading";
import { useAuth } from "../../contexts/auth-context";

export const gradingParametersKey = (commodityId?: string | null) =>
  ["grading", "parameters", commodityId ?? ""] as const;

export const useGradingParameters = (commodityId?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<GradingParameter[]>({
    queryKey: gradingParametersKey(commodityId),
    queryFn: async () => {
      if (!commodityId) return [];
      const { data } = await gradingRoutes.parameters(commodityId);
      const raw = data.responseData;
      if (Array.isArray(raw)) return raw;
      const obj = (raw ?? {}) as { items?: GradingParameter[] };
      return Array.isArray(obj.items) ? obj.items : [];
    },
    enabled: isAuthenticated && Boolean(commodityId),
    staleTime: 30_000,
  });
};
