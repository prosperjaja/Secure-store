"use client";

import { QueryClient } from "@tanstack/react-query";

import { wmClientDetailKey } from "./use-wm-client";

/**
 * Refresh every manager view that shows stock or the requests moving it,
 * after a manager acts: a deposit or its edit, a withdrawal or listing filed
 * for a client, its payment, cancellation or dispatch. The keys are
 * prefixes, so every page, filter and tab is covered; only what's on screen
 * refetches, the rest on next view. Without `clientId`, every client's page
 * is refreshed.
 */
export const invalidateWmStock = (
  queryClient: QueryClient,
  clientId?: string
) => {
  // The client's page: detail and action items, receipts, transactions,
  // and the receipts the on-behalf wizards offer.
  queryClient.invalidateQueries({
    queryKey: clientId ? wmClientDetailKey(clientId) : ["wm", "client"],
  });
  // The clients list (receipt count, last deposit, fees owed) and its stats.
  queryClient.invalidateQueries({ queryKey: ["wm", "clients"] });
  // Dashboard cards and the movement chart.
  queryClient.invalidateQueries({ queryKey: ["wm", "dashboard"] });
  // Commodity management: volumes, stats and the receipts table, plus the
  // receipt detail it and the client page open.
  queryClient.invalidateQueries({ queryKey: ["wm", "commodities"] });
  queryClient.invalidateQueries({ queryKey: ["wm", "commodity-stats"] });
  queryClient.invalidateQueries({ queryKey: ["wm", "commodity-receipts"] });
  queryClient.invalidateQueries({ queryKey: ["wm", "receipt"] });
  // Withdrawal management and transaction reports, with their stats.
  queryClient.invalidateQueries({ queryKey: ["wm", "withdrawals"] });
  queryClient.invalidateQueries({ queryKey: ["wm", "transactions"] });
};
