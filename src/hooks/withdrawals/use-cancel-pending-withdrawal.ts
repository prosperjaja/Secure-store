"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { withdrawalRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { invalidateWmStock } from "../wm/invalidate-wm-stock";
import { wmWithdrawalDetailKey } from "../wm/use-wm-withdrawal-detail";

interface CancelArgs {
  id: string;
  /** Optional context line for the audit trail (e.g. "client walked away"). */
  reason?: string;
}

/**
 * Cancel a withdrawal still at PENDING_PAYMENT: the owning client, a
 * tenant admin, or a manager assigned to the receipt's warehouse
 * (`POST /withdrawals/:id/cancel`). It closes as REJECTED with the reason;
 * nothing is held before payment, so the receipt is unchanged. After
 * payment it's 409 WITHDRAWAL_NOT_PENDING_PAYMENT, and an admin rejects
 * instead (useRejectWithdrawal).
 */
export const useCancelPendingWithdrawal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: CancelArgs) => {
      const { data } = await withdrawalRoutes.cancel(
        id,
        reason ? { reason } : undefined
      );
      return data.responseData;
    },
    onSuccess: (_data, { id }) => {
      notifySuccess(
        "Pending withdrawal cancelled. The receipt is unchanged.",
        "Cancelled"
      );
      queryClient.invalidateQueries({ queryKey: ["withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
      // No stock moves, but the manager's pending counts, transaction
      // statuses and the withdrawal's own detail do.
      queryClient.invalidateQueries({ queryKey: wmWithdrawalDetailKey(id) });
      invalidateWmStock(queryClient);
    },
    onError: (error) => notifyError(error, "Couldn't cancel withdrawal"),
  });
};
