"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";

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
      queryClient.invalidateQueries({ queryKey: ["wm", "withdrawals"] });
      notifySuccess(data, "Dispatch triggered");
    },
    onError: (error) => notifyError(error, "Could not trigger dispatch"),
  });
};
