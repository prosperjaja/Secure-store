"use client";

import { useQuery } from "@tanstack/react-query";

import { adminReceiptRoutes } from "../../api";
import { AdminReceipt } from "../../api/types/admin-receipts";
import { useAuth } from "../../contexts/auth-context";

export const PENDING_APPROVALS_KEY = ["admin", "receipts", "pending"] as const;

export const usePendingApprovals = (options?: { enabled?: boolean }) => {
  const { isAuthenticated } = useAuth();

  return useQuery<AdminReceipt[]>({
    queryKey: PENDING_APPROVALS_KEY,
    queryFn: async () => {
      const { data } = await adminReceiptRoutes.pendingApprovals();
      const raw = data.responseData;
      if (Array.isArray(raw)) return raw;
      const obj = (raw ?? {}) as { data?: AdminReceipt[] };
      return Array.isArray(obj.data) ? obj.data : [];
    },
    enabled: isAuthenticated && (options?.enabled ?? true),
    staleTime: 15_000,
  });
};
