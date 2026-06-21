"use client";

import { useQuery } from "@tanstack/react-query";

import { adminReceiptRoutes } from "../../api";
import { AdminReceiptStatsResponse } from "../../api/types/admin-receipts";
import { useAuth } from "../../contexts/auth-context";

export const ADMIN_RECEIPT_STATS_KEY = ["admin", "receipts", "stats"] as const;

/**
 * Counts for the four TA receipt-management header cards. Backend joins
 * across non-SPLIT receipts so the FE just binds each field.
 */
export const useAdminReceiptStats = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<AdminReceiptStatsResponse>({
    queryKey: ADMIN_RECEIPT_STATS_KEY,
    queryFn: async () => {
      const { data } = await adminReceiptRoutes.stats();
      return data.responseData;
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
};
