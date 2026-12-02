"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { withdrawalRoutes } from "../../api";
import { meDashboardKey } from "../me/use-me-dashboard";
import { RECEIPT_STATS_KEY } from "../receipts/use-receipt-stats";
import { invalidateWmStock } from "../wm/invalidate-wm-stock";

interface ConfirmPaymentArgs {
  id: string;
}

export const useConfirmWithdrawalPayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (args: ConfirmPaymentArgs) => {
      const { data } = await withdrawalRoutes.confirmPayment(args.id);
      return data.responseData;
    },
    onSuccess: () => {
      // Dashboard figures and receipt stats should reflect the new state.
      queryClient.invalidateQueries({ queryKey: meDashboardKey });
      queryClient.invalidateQueries({ queryKey: RECEIPT_STATS_KEY });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
      // Paying holds the quantity. A manager collecting at the desk has the
      // client's page open underneath; nothing here names the client.
      invalidateWmStock(queryClient);
    },
    // No onError toast: the caller handles its flow codes and toasts the
    // rest once.
  });
};
