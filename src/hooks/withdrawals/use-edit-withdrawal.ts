"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { withdrawalRoutes } from "../../api";
import { EditWithdrawalPayload } from "../../api/types/withdrawals";
import { notifyError, notifySuccess } from "../../lib/notifications";

/**
 * Edit reason / plannedDate / editReason on an in-flight withdrawal. State
 * + role gating is server-enforced — the calling UI uses
 * `canEditWithdrawal` to decide whether to show the Edit affordance, but
 * the server is the source of truth.
 */
export const useEditWithdrawal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: EditWithdrawalPayload;
    }) => {
      const { data } = await withdrawalRoutes.edit(id, payload);
      return data.responseData;
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["wm", "withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "transactions"] });
      notifySuccess(res?.message ?? "Withdrawal updated.", "Withdrawal updated");
    },
    onError: (error) => notifyError(error, "Couldn't update the withdrawal"),
  });
};
