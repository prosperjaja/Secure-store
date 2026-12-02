"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { EditDepositPayload } from "../../api/types/wm";
import { API_ERR } from "../../api/types/common";
import { errorCode, notifyError, notifySuccess } from "../../lib/notifications";

import { invalidateWmStock } from "./invalidate-wm-stock";

/**
 * WM-side deposit edit (`PATCH /manager/deposits/:receiptId`). Allowed only
 * while the receipt is still PENDING_APPROVAL; the backend 409s otherwise
 * and tells the WM to ask their TA via the admin endpoint.
 *
 * `changedFields[]` on the response lets the caller patch only the cells
 * that actually moved — handy for the receipt detail view that's already
 * mounted when the edit fires.
 */
export const useEditWmDeposit = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      receiptId,
      payload,
    }: {
      receiptId: string;
      payload: EditDepositPayload;
    }) => {
      const { data } = await wmRoutes.editDeposit(receiptId, payload);
      return data.responseData;
    },
    onSuccess: (res) => {
      // The deposit lives across several manager-scoped views — invalidate
      // anything that might render the receipt or its derived counts.
      invalidateWmStock(queryClient);
      notifySuccess(
        res?.message ?? "Deposit updated.",
        "Deposit updated"
      );
    },
    onError: (error) => {
      // The edit modal names the failing parameters itself.
      if (errorCode(error) === API_ERR.DEPOSIT_FAILS_GRADING) return;
      notifyError(error, "Couldn't update the deposit");
    },
  });
};
