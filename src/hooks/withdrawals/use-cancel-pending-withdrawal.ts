"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { withdrawalRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";

interface CancelArgs {
  id: string;
  /** Optional context line for the audit trail (e.g. "client walked away"). */
  reason?: string;
}

/**
 * WM/owner-side cancellation of a withdrawal still at PENDING_PAYMENT.
 * Hits the same `/withdrawals/:id/reject` endpoint as the TA flow, but
 * surfaces "cancelled" wording (this is the legitimate-flow exit, not an
 * admin rejecting paid work) and invalidates the WM/client query keys
 * instead of the admin's pending-approvals.
 *
 * The BE's PENDING_PAYMENT path is no-ledger-work (just stamps REJECTED),
 * which is why this is safe to expose to WM/owner without admin gating.
 * Post-confirm rows (PAID_PENDING_APPROVAL+) should still go through
 * useRejectWithdrawal — that path runs ledger.release first.
 */
export const useCancelPendingWithdrawal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: CancelArgs) => {
      const { data } = await withdrawalRoutes.reject(
        id,
        reason ? { reason } : undefined
      );
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess(
        "Pending withdrawal cancelled. The receipt is unchanged.",
        "Cancelled"
      );
      queryClient.invalidateQueries({ queryKey: ["wm", "withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
      queryClient.invalidateQueries({ queryKey: ["wm", "client"] });
    },
    onError: (error) => notifyError(error, "Couldn't cancel withdrawal"),
  });
};
