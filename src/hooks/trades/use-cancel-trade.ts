"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tradeRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { TRADE_LISTINGS_KEY } from "./use-trade-listings";
import { DASHBOARD_SUMMARY_KEY } from "../dashboard/use-dashboard-summary";
import { RECEIPT_STATS_KEY } from "../receipts/use-receipt-stats";

export const useCancelTrade = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await tradeRoutes.cancel(id);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess("Listing cancelled.", "Trade cancelled");
      queryClient.invalidateQueries({ queryKey: TRADE_LISTINGS_KEY });
      queryClient.invalidateQueries({ queryKey: DASHBOARD_SUMMARY_KEY });
      queryClient.invalidateQueries({ queryKey: RECEIPT_STATS_KEY });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
    },
    onError: (error) => notifyError(error, "Could not cancel listing"),
  });
};
