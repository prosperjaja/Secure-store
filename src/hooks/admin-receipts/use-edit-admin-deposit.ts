"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { adminReceiptRoutes } from "../../api";
import { EditDepositPayload } from "../../api/types/wm";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { adminReceiptDetailKey } from "./use-admin-receipt";

/**
 * TA-side deposit edit (`PATCH /admin/receipts/:receiptId/deposit-edit`).
 * Allowed in more states than the WM endpoint, with field restrictions
 * the server enforces (only grade / measurements / dateOfDeposit /
 * editReason on ACTIVE receipts).
 */
export const useEditAdminDeposit = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      receiptId,
      payload,
    }: {
      receiptId: string;
      payload: EditDepositPayload;
    }) => {
      const { data } = await adminReceiptRoutes.editDeposit(receiptId, payload);
      return data.responseData;
    },
    onSuccess: (res, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "receipts"] });
      queryClient.invalidateQueries({
        queryKey: adminReceiptDetailKey(variables.receiptId),
      });
      queryClient.invalidateQueries({
        queryKey: ["admin", "receipts", "stats"],
      });
      queryClient.invalidateQueries({
        queryKey: ["admin", "receipts", "pending"],
      });
      notifySuccess(res?.message ?? "Deposit updated.", "Deposit updated");
    },
    onError: (error) => notifyError(error, "Couldn't update the deposit"),
  });
};
