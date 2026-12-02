"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { loanRoutes } from "../../api";
import { RejectLoanPayload } from "../../api/types/loans";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { tenantAdminDashboardKey } from "../dashboard/use-tenant-admin-dashboard";

interface RejectLoanArgs {
  id: string;
  reason?: string;
}

export const useRejectLoan = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: RejectLoanArgs) => {
      const payload: RejectLoanPayload | undefined = reason ? { reason } : undefined;
      const { data } = await loanRoutes.reject(id, payload);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess(
        "Loan rejected. The client is told your reason.",
        "Loan updated"
      );
      queryClient.invalidateQueries({ queryKey: ["loans"] });
      // Loan rows surface as HELD_LOAN receipts in the TA receipt views.
      queryClient.invalidateQueries({ queryKey: ["admin", "receipts"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "transactions"] });
      queryClient.invalidateQueries({ queryKey: tenantAdminDashboardKey });
    },
    onError: (error) => notifyError(error, "Could not reject loan"),
  });
};
