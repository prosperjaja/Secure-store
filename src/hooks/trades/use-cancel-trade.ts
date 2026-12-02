"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tradeRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { TRADE_LISTINGS_KEY } from "./use-trade-listings";
import { meDashboardKey } from "../me/use-me-dashboard";
import { RECEIPT_STATS_KEY } from "../receipts/use-receipt-stats";

export interface CancelTradeVars {
  id: string;
  /** The seller delisting their own listing, rather than an admin. */
  mine: boolean;
}

/**
 * Take a listing down: `POST /trades/:id/cancel`. The seller can delist
 * their own (another client's answers 404); a tenant admin can cancel any.
 * The receipt becomes active again.
 */
export const useCancelTrade = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: CancelTradeVars) => {
      const { data } = await tradeRoutes.cancel(id);
      return data.responseData;
    },
    onSuccess: (_data, { mine }) => {
      notifySuccess(
        mine
          ? "Your receipt is active again."
          : "The seller's receipt is active again.",
        mine ? "Listing taken down" : "Listing cancelled"
      );
      queryClient.invalidateQueries({ queryKey: TRADE_LISTINGS_KEY });
      queryClient.invalidateQueries({ queryKey: meDashboardKey });
      queryClient.invalidateQueries({ queryKey: RECEIPT_STATS_KEY });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
      queryClient.invalidateQueries({
        queryKey: ["withdrawals", "eligible-receipts"],
      });
      queryClient.invalidateQueries({ queryKey: ["me", "transactions"] });
    },
    onError: (error, { mine }) => {
      // Whatever went wrong, the list on screen may be out of date. A
      // listing that sold, was taken down or lapsed first answers 409
      // TRADE_NOT_LISTED, which has its own copy.
      queryClient.invalidateQueries({ queryKey: TRADE_LISTINGS_KEY });
      notifyError(error, mine ? "Couldn't delist" : "Couldn't cancel listing");
    },
  });
};
