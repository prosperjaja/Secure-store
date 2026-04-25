"use client";

import { useQuery } from "@tanstack/react-query";
import { commodityRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";

export const MY_COMMODITIES_KEY = ["commodities", "mine"] as const;

export const useMyCommodities = () => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: MY_COMMODITIES_KEY,
    queryFn: async () => {
      const { data } = await commodityRoutes.mine();
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
