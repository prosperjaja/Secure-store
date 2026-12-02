"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { loanRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { tenantAdminDashboardKey } from "../dashboard/use-tenant-admin-dashboard";

export const useApproveLoan = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await loanRoutes.approve(id);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess("Loan approved.", "Loan updated");
      queryClient.invalidateQueries({ queryKey: ["loans"] });
      // Loan rows surface as HELD_LOAN receipts in the TA receipt views.
      queryClient.invalidateQueries({ queryKey: ["admin", "receipts"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "transactions"] });
      queryClient.invalidateQueries({ queryKey: tenantAdminDashboardKey });
    },
    onError: (error) => notifyError(error, "Could not approve loan"),
  });
};
