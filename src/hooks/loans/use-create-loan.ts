"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { loanRoutes, wmRoutes } from "../../api";
import { notifyError } from "../../lib/notifications";
import { CreateLoanPayload } from "../../api/types/loans";
import { DASHBOARD_SUMMARY_KEY } from "../dashboard/use-dashboard-summary";
import { RECEIPT_STATS_KEY } from "../receipts/use-receipt-stats";

/**
 * Create a loan application. When `onBehalfClientId` is provided we POST to
 * the manager on-behalf-of endpoint; otherwise the client-self endpoint.
 */
export const useCreateLoan = (onBehalfClientId?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateLoanPayload) => {
      const { data } = onBehalfClientId
        ? await wmRoutes.createClientLoan(onBehalfClientId, payload)
        : await loanRoutes.create(payload);
      return data.responseData;
    },
    onSuccess: () => {
      // Dashboard + receipt totals should reflect the newly pledged receipt.
      queryClient.invalidateQueries({ queryKey: DASHBOARD_SUMMARY_KEY });
      queryClient.invalidateQueries({ queryKey: RECEIPT_STATS_KEY });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
      queryClient.invalidateQueries({
        queryKey: ["loans", "pledgeable-receipts"],
      });
      if (onBehalfClientId) {
        queryClient.invalidateQueries({
          queryKey: ["wm", "client", onBehalfClientId],
        });
      }
    },
    onError: (error) => notifyError(error, "Could not submit loan application"),
  });
};
