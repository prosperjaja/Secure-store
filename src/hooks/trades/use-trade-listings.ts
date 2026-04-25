"use client";

import { useQuery } from "@tanstack/react-query";
import { tradeRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";

export const TRADE_LISTINGS_KEY = ["trades", "listings"] as const;

export const useTradeListings = () => {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: TRADE_LISTINGS_KEY,
    queryFn: async () => {
      const { data } = await tradeRoutes.listings();
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
