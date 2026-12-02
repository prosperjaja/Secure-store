"use client";

import { useQuery } from "@tanstack/react-query";

import { referencePriceRoutes } from "../../api/endpoints/reference-prices";
import { ReferencePriceList } from "../../api/types/reference-prices";
import { useAuth } from "../../contexts/auth-context";

/** Query keys. Invalidate `all` after setting a price. */
export const referencePriceKeys = {
  all: ["admin", "reference-prices"] as const,
  list: () => [...referencePriceKeys.all, "list"] as const,
  detail: (commodityId: string) =>
    [...referencePriceKeys.all, "detail", commodityId] as const,
};

const EMPTY: ReferencePriceList = { items: [], total: 0, unpriced: 0 };

/** Every commodity of the organisation with its current price. */
export const useReferencePrices = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<ReferencePriceList>({
    queryKey: referencePriceKeys.list(),
    queryFn: async () => {
      const { data } = await referencePriceRoutes.list();
      const raw = data.responseData;
      if (!raw || !Array.isArray(raw.items)) return EMPTY;
      return {
        items: raw.items,
        total: typeof raw.total === "number" ? raw.total : raw.items.length,
        unpriced:
          typeof raw.unpriced === "number"
            ? raw.unpriced
            : raw.items.filter((i) => !i.current).length,
      };
    },
    enabled: isAuthenticated,
  });
};
