"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { adminReceiptRoutes } from "../../api";
import {
  AdminReceipt,
  AdminReceiptListMeta,
  PendingApprovalsParams,
} from "../../api/types/admin-receipts";
import { useAuth } from "../../contexts/auth-context";

export const PENDING_APPROVALS_KEY = ["admin", "receipts", "pending"] as const;

export const pendingApprovalsKey = (params?: PendingApprovalsParams) =>
  [...PENDING_APPROVALS_KEY, params ?? {}] as const;

/**
 * What waits on the tenant admin, oldest first, a page at a time (B-19).
 * Counts come from `meta.total`: `items` is only the page asked for.
 */
export const usePendingApprovals = (
  params?: PendingApprovalsParams,
  options?: { enabled?: boolean; refetchInterval?: number },
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<{ items: AdminReceipt[]; meta?: AdminReceiptListMeta }>({
    queryKey: pendingApprovalsKey(params),
    queryFn: async () => {
      const { data } = await adminReceiptRoutes.pendingApprovals(params);
      const raw = data.responseData;
      return {
        items: Array.isArray(raw?.data) ? raw.data : [],
        meta: raw?.meta,
      };
    },
    enabled: isAuthenticated && (options?.enabled ?? true),
    refetchInterval: options?.refetchInterval,
    staleTime: 15_000,
    placeholderData: keepPreviousData,
  });
};
