"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tradeRoutes, wmRoutes } from "../../api";
import { CreateTradePayload } from "../../api/types/trades";
import { TRADE_LISTINGS_KEY } from "./use-trade-listings";
import { meDashboardKey } from "../me/use-me-dashboard";
import { RECEIPT_STATS_KEY } from "../receipts/use-receipt-stats";
import { invalidateWmStock } from "../wm/invalidate-wm-stock";
import { useIdempotencyKeys } from "../../lib/idempotency";

/**
 * List a receipt for sale. With `onBehalfClientId` a warehouse manager lists
 * the client's receipt (`POST /manager/clients/:id/trades`, same body);
 * otherwise the client lists their own (`POST /trades`).
 */
export const useCreateTrade = (onBehalfClientId?: string) => {
  const queryClient = useQueryClient();
  // A re-sent listing (a dropped connection) isn't listed twice.
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: CreateTradePayload) => {
      const key = keys.keyFor(payload);
      const { data } = onBehalfClientId
        ? await wmRoutes.createClientTrade(onBehalfClientId, payload, key)
        : await tradeRoutes.create(payload, key);
      return data.responseData;
    },
    onSuccess: () => {
      keys.renew();
      // The receipt is held now: it leaves every "active" list.
      queryClient.invalidateQueries({ queryKey: TRADE_LISTINGS_KEY });
      queryClient.invalidateQueries({ queryKey: meDashboardKey });
      queryClient.invalidateQueries({ queryKey: RECEIPT_STATS_KEY });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
      queryClient.invalidateQueries({
        queryKey: ["withdrawals", "eligible-receipts"],
      });
      queryClient.invalidateQueries({ queryKey: ["me", "transactions"] });
      if (onBehalfClientId) invalidateWmStock(queryClient, onBehalfClientId);
    },
    // No onError toast: the review step shows PIN and code refusals inline
    // and toasts everything else once.
  });
};
