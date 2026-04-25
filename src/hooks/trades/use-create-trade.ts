"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tradeRoutes } from "../../api";
import { notifyError } from "../../lib/notifications";
import { CreateTradePayload } from "../../api/types/trades";
import { TRADE_LISTINGS_KEY } from "./use-trade-listings";
import { DASHBOARD_SUMMARY_KEY } from "../dashboard/use-dashboard-summary";
import { RECEIPT_STATS_KEY } from "../receipts/use-receipt-stats";

export const useCreateTrade = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateTradePayload) => {
      const { data } = await tradeRoutes.create(payload);
      return data.responseData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TRADE_LISTINGS_KEY });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_SUMMARY_KEY });
      queryClient.invalidateQueries({ queryKey: RECEIPT_STATS_KEY });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
    },
    onError: (error) => notifyError(error, "Could not list trade"),
  });
};
