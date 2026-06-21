"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { withdrawalRoutes } from "../../api";
import { ConfirmPaymentPayload } from "../../api/types/withdrawals";
import { notifyError } from "../../lib/notifications";
import { DASHBOARD_SUMMARY_KEY } from "../dashboard/use-dashboard-summary";
import { RECEIPT_STATS_KEY } from "../receipts/use-receipt-stats";

interface ConfirmPaymentArgs {
  id: string;
  payload?: ConfirmPaymentPayload;
}

export const useConfirmWithdrawalPayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (args: ConfirmPaymentArgs) => {
      const { data } = await withdrawalRoutes.confirmPayment(
        args.id,
        args.payload
      );
      return data.responseData;
    },
    onSuccess: () => {
      // Dashboard figures and receipt stats should reflect the new state.
      queryClient.invalidateQueries({ queryKey: DASHBOARD_SUMMARY_KEY });
      queryClient.invalidateQueries({ queryKey: RECEIPT_STATS_KEY });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
    },
    onError: (error) => notifyError(error, "Could not confirm payment"),
  });
};
