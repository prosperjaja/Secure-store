"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { loanRoutes } from "../../api";
import { RepayLoanPayload } from "../../api/types/loans";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { tenantAdminDashboardKey } from "../dashboard/use-tenant-admin-dashboard";

interface RepayLoanArgs {
  id: string;
  data?: RepayLoanPayload;
}

export const useRepayLoan = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: RepayLoanArgs) => {
      const { data: res } = await loanRoutes.repay(id, data);
      return res.responseData;
    },
    onSuccess: () => {
      notifySuccess("Repayment recorded.", "Loan updated");
      queryClient.invalidateQueries({ queryKey: ["loans"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "transactions"] });
      queryClient.invalidateQueries({ queryKey: tenantAdminDashboardKey });
    },
    onError: (error) => notifyError(error, "Could not record repayment"),
  });
};
