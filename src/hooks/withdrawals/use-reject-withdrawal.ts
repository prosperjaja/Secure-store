"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { withdrawalRoutes } from "../../api";
import { RejectWithdrawalPayload } from "../../api/types/withdrawals";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { PENDING_APPROVALS_KEY } from "../admin-receipts/use-pending-approvals";
import { tenantAdminDashboardKey } from "../dashboard/use-tenant-admin-dashboard";

interface RejectWithdrawalArgs {
  id: string;
  reason?: string;
}

export const useRejectWithdrawal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: RejectWithdrawalArgs) => {
      const payload: RejectWithdrawalPayload | undefined = reason
        ? { reason }
        : undefined;
      const { data } = await withdrawalRoutes.reject(id, payload);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess(
        "Withdrawal rejected. The client is told your reason.",
        "Withdrawal updated"
      );
      queryClient.invalidateQueries({ queryKey: ["withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "receipts"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "transactions"] });
      queryClient.invalidateQueries({ queryKey: PENDING_APPROVALS_KEY });
      queryClient.invalidateQueries({ queryKey: tenantAdminDashboardKey });
    },
    onError: (error) => notifyError(error, "Could not reject withdrawal"),
  });
};
