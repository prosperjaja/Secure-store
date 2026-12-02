"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { API_ERR } from "../../api/types/common";
import { CreateWmDepositPayload } from "../../api/types/wm";
import { errorCode, notifyError, notifySuccess } from "../../lib/notifications";

import { invalidateWmStock } from "./invalidate-wm-stock";
import { useIdempotencyKeys } from "../../lib/idempotency";

/** Refusals the deposit form explains inline, next to the measurements. */
export const INLINE_DEPOSIT_ERRORS: ReadonlySet<string> = new Set([
  API_ERR.DEPOSIT_FAILS_GRADING,
  API_ERR.STORAGE_FEE_POLICY_MISSING,
  API_ERR.FEE_POLICY_UNIT_MISMATCH,
]);

export const useCreateWmDeposit = () => {
  const queryClient = useQueryClient();
  // A re-sent deposit (a dropped connection) doesn't issue a second receipt.
  const keys = useIdempotencyKeys();

  return useMutation({
    mutationFn: async (payload: CreateWmDepositPayload) => {
      const { data } = await wmRoutes.createDeposit(
        payload,
        keys.keyFor(payload),
      );
      return data;
    },
    onSuccess: (data, variables) => {
      keys.renew();
      // The deposit drawer opens from the client page and the
      // commodity-management page, and the new receipt also feeds the WM
      // dashboard and transaction reports — refresh all of them.
      invalidateWmStock(queryClient, variables.clientId);
      notifySuccess(
        data,
        "Deposit submitted — pending tenant-admin approval"
      );
    },
    onError: (error) => {
      const code = errorCode(error);
      if (code && INLINE_DEPOSIT_ERRORS.has(code)) return;
      notifyError(error, "Could not create deposit");
    },
  });
};
