"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { adminReceiptRoutes } from "../../api";
import { ApproveReceiptPayload } from "../../api/types/admin-receipts";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { adminReceiptDetailKey } from "./use-admin-receipt";
import { PENDING_APPROVALS_KEY } from "./use-pending-approvals";

export const useApproveReceipt = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: ApproveReceiptPayload;
    }) => {
      const { data } = await adminReceiptRoutes.approve(id, payload);
      return data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "receipts"] });
      queryClient.invalidateQueries({
        queryKey: adminReceiptDetailKey(variables.id),
      });
      queryClient.invalidateQueries({ queryKey: PENDING_APPROVALS_KEY });
      notifySuccess(data, "Receipt approved");
    },
    onError: (error) => notifyError(error, "Could not approve receipt"),
  });
};
