"use client";

import { useQuery } from "@tanstack/react-query";
import { receiptRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";

export const RECEIPT_STATS_KEY = ["receipts", "stats"] as const;

export const useReceiptStats = () => {
  const { isAuthenticated } = useAuth();

  return useQuery({
    queryKey: RECEIPT_STATS_KEY,
    queryFn: async () => {
      const { data } = await receiptRoutes.stats();
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
