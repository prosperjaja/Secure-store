"use client";

import { useQuery } from "@tanstack/react-query";
import { withdrawalRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";

export const ELIGIBLE_RECEIPTS_KEY = ["withdrawals", "eligible-receipts"] as const;

export const useEligibleReceipts = () => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: ELIGIBLE_RECEIPTS_KEY,
    queryFn: async () => {
      const { data } = await withdrawalRoutes.eligibleReceipts();
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
