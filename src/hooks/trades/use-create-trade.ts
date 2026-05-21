"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tradeRoutes, wmRoutes } from "../../api";
import { notifyError } from "../../lib/notifications";
import { CreateTradePayload } from "../../api/types/trades";
import { TRADE_LISTINGS_KEY } from "./use-trade-listings";
import { DASHBOARD_SUMMARY_KEY } from "../dashboard/use-dashboard-summary";
import { RECEIPT_STATS_KEY } from "../receipts/use-receipt-stats";

/**
 * List a receipt for trade. When `onBehalfClientId` is provided we POST to
 * the manager on-behalf-of endpoint; otherwise the client-self endpoint.
 */
export const useCreateTrade = (onBehalfClientId?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateTradePayload) => {
      const { data } = onBehalfClientId
        ? await wmRoutes.createClientTrade(onBehalfClientId, payload)
        : await tradeRoutes.create(payload);
      return data.responseData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TRADE_LISTINGS_KEY });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_SUMMARY_KEY });
      queryClient.invalidateQueries({ queryKey: RECEIPT_STATS_KEY });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
      if (onBehalfClientId) {
        queryClient.invalidateQueries({
          queryKey: ["wm", "client", onBehalfClientId],
        });
      }
    },
    onError: (error) => notifyError(error, "Could not list trade"),
  });
};
