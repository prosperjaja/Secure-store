"use client";

import { useQuery } from "@tanstack/react-query";
import { tradeRoutes } from "../../api";
import { TradeListing } from "../../api/types/trades";
import { useAuth } from "../../contexts/auth-context";

export const TRADE_LISTINGS_KEY = ["trades", "listings"] as const;

/**
 * The marketplace: every open listing in the organisation, newest first (a
 * warehouse manager gets their warehouses' only). Lapsed listings are left
 * out even before the expiry job takes them down.
 */
export const useTradeListings = () => {
  const { isAuthenticated } = useAuth();
  return useQuery<TradeListing[]>({
    queryKey: TRADE_LISTINGS_KEY,
    queryFn: async () => {
      const { data } = await tradeRoutes.listings();
      return data.responseData ?? [];
    },
    enabled: isAuthenticated,
  });
};
