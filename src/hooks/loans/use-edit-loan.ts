"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { loanRoutes } from "../../api";
import { EditLoanPayload } from "../../api/types/loans";
import { notifyError, notifySuccess } from "../../lib/notifications";

/**
 * Edit a loan. On PENDING the server may recompute totalInterest /
 * monthlyPayment / tenureMonths when amount or financier change — those
 * are echoed back in `changedFields[]` so the caller can refresh the
 * derived columns without a roundtrip.
 */
export const useEditLoan = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: EditLoanPayload;
    }) => {
      const { data } = await loanRoutes.edit(id, payload);
      return data.responseData;
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["loans"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "transactions"] });
      notifySuccess(res?.message ?? "Loan updated.", "Loan updated");
    },
    onError: (error) => notifyError(error, "Couldn't update the loan"),
  });
};
