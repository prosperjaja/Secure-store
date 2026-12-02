"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { invalidateWmStock } from "./invalidate-wm-stock";
import { wmWithdrawalDetailKey } from "./use-wm-withdrawal-detail";

export const useWmDispatchWithdrawal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await wmRoutes.dispatchWithdrawal(id);
      return data;
    },
    onSuccess: (data, id) => {
      queryClient.invalidateQueries({ queryKey: wmWithdrawalDetailKey(id) });
      // The goods are out: the held receipt is used up wherever it shows.
      invalidateWmStock(queryClient);
      // Goods that leave after the paid-for period owe a late fee. It
      // doesn't hold up the dispatch; the warehouse collects it (D-17).
      const lateFee = Number(data.responseData?.finalFees?.lateFee ?? 0);
      notifySuccess(
        lateFee > 0
          ? `The goods left after the paid-for period, so a late fee of ₦${lateFee.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} applies. Collect it from the client; they've been told.`
          : "The goods are on their way out. The receipt is updated.",
        "Dispatched"
      );
    },
    onError: (error) => notifyError(error, "Could not trigger dispatch"),
  });
};
