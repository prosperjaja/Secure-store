"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tradeRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { SettleTradePayload } from "../../api/types/trades";
import { TRADE_LISTINGS_KEY } from "./use-trade-listings";
import { DASHBOARD_SUMMARY_KEY } from "../dashboard/use-dashboard-summary";
import { RECEIPT_STATS_KEY } from "../receipts/use-receipt-stats";

interface SettleArgs extends SettleTradePayload {
  id: string;
}

export const useSettleTrade = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, buyerId }: SettleArgs) => {
      const { data } = await tradeRoutes.settle(id, { buyerId });
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess("Trade settled.", "Settlement complete");
      queryClient.invalidateQueries({ queryKey: TRADE_LISTINGS_KEY });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_SUMMARY_KEY });
      queryClient.invalidateQueries({ queryKey: RECEIPT_STATS_KEY });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
    },
    onError: (error) => notifyError(error, "Could not settle trade"),
  });
};
