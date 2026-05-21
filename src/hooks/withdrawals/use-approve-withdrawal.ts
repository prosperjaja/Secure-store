"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { withdrawalRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { PENDING_APPROVALS_KEY } from "../admin-receipts/use-pending-approvals";
import { tenantAdminDashboardKey } from "../dashboard/use-tenant-admin-dashboard";

/**
 * TA approval for an in-flight withdrawal. Replaces the (incorrect) call to
 * `/admin/receipts/:id/approve` for HELD_WITHDRAWAL receipts — the ledger
 * transitions the held node's approvalStatus PENDING → APPROVED as part of
 * the withdrawal-approve flow itself.
 */
export const useApproveWithdrawal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await withdrawalRoutes.approve(id);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess("Withdrawal approved.", "Withdrawal updated");
      queryClient.invalidateQueries({ queryKey: ["withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "receipts"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "transactions"] });
      queryClient.invalidateQueries({ queryKey: PENDING_APPROVALS_KEY });
      queryClient.invalidateQueries({ queryKey: tenantAdminDashboardKey });
    },
    onError: (error) => notifyError(error, "Could not approve withdrawal"),
  });
};
