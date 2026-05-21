"use client";

import { useQuery } from "@tanstack/react-query";
import { withdrawalRoutes, wmRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";
import {
  EligibleReceipt,
  EligibleReceiptsParams,
} from "../../api/types/withdrawals";

export const eligibleReceiptsKey = (params?: EligibleReceiptsParams) =>
  ["withdrawals", "eligible-receipts", params ?? {}] as const;

/** Kept for back-compat; equal to the unparameterised key. */
export const ELIGIBLE_RECEIPTS_KEY = eligibleReceiptsKey();

export const wmEligibleReceiptsKey = (clientId: string) =>
  ["wm", "client", clientId, "eligible-receipts"] as const;

/**
 * Eligible receipts for withdrawal. When `onBehalfClientId` is provided we
 * fetch the manager-scoped list for that client; otherwise the client-self
 * list for the signed-in user — narrowed by `warehouseId` / `commodityId`
 * when those filters are passed (the new cascading-selector flow).
 */
export const useEligibleReceipts = (
  onBehalfClientId?: string,
  params?: EligibleReceiptsParams
) => {
  const { isAuthenticated } = useAuth();
  const onBehalf = Boolean(onBehalfClientId);

  return useQuery<EligibleReceipt[]>({
    queryKey: onBehalf
      ? wmEligibleReceiptsKey(onBehalfClientId as string)
      : eligibleReceiptsKey(params),
    queryFn: async () => {
      const { data } = onBehalf
        ? await wmRoutes.clientEligibleReceipts(onBehalfClientId as string)
        : await withdrawalRoutes.eligibleReceipts(params);
      return (data.responseData ?? []) as EligibleReceipt[];
    },
    enabled: isAuthenticated,
  });
};
