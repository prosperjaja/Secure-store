"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { WmCommodityGradingParameters } from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmGradingParametersKey = (commodityId?: string | null) =>
  ["wm", "grading-parameters", commodityId ?? ""] as const;

export const useWmCommodityGradingParameters = (
  commodityId?: string | null
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmCommodityGradingParameters>({
    queryKey: wmGradingParametersKey(commodityId),
    queryFn: async () => {
      const { data } = await wmRoutes.commodityGradingParameters(
        commodityId as string
      );
      const raw = data.responseData;
      return {
        commodityId: raw?.commodityId ?? (commodityId as string),
        commodity: raw?.commodity,
        unitOfMeasure: raw?.unitOfMeasure,
        gradingLogic: raw?.gradingLogic,
        numberOfGrades: raw?.numberOfGrades,
        parameters: Array.isArray(raw?.parameters) ? raw.parameters : [],
      };
    },
    enabled: isAuthenticated && Boolean(commodityId),
    staleTime: 30_000,
  });
};
