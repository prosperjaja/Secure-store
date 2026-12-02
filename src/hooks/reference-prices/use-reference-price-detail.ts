"use client";

import { useQuery } from "@tanstack/react-query";

import { referencePriceRoutes } from "../../api/endpoints/reference-prices";
import { ReferencePriceDetail } from "../../api/types/reference-prices";
import { useAuth } from "../../contexts/auth-context";
import { referencePriceKeys } from "./use-reference-prices";

/** One commodity's current price, scheduled prices and history. */
export const useReferencePriceDetail = (
  commodityId: string | null | undefined,
  options: { enabled?: boolean } = {},
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<ReferencePriceDetail>({
    queryKey: referencePriceKeys.detail(commodityId ?? ""),
    queryFn: async () => {
      const { data } = await referencePriceRoutes.detail(commodityId as string);
      const raw = data.responseData;
      return {
        ...raw,
        scheduled: Array.isArray(raw?.scheduled) ? raw.scheduled : [],
        history: Array.isArray(raw?.history) ? raw.history : [],
      };
    },
    enabled:
      isAuthenticated && Boolean(commodityId) && (options.enabled ?? true),
  });
};
