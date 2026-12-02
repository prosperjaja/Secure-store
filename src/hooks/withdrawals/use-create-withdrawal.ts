"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { withdrawalRoutes, wmRoutes } from "../../api";
import { API_ERR } from "../../api/types/common";
import { errorCode, notifyError } from "../../lib/notifications";
import { CreateWithdrawalPayload } from "../../api/types/withdrawals";
import {
  WITHDRAWAL_ERR,
  extractWithdrawalError,
} from "../../lib/withdrawal-error";
import { extractSecurityError } from "../../lib/security-error";
import { invalidateWmStock } from "../wm/invalidate-wm-stock";
import { useIdempotencyKeys } from "../../lib/idempotency";

/**
 * Codes the caller handles itself (inline modal / specific toast).
 * The hook stays silent for these so the user doesn't see both a generic
 * "Could not create withdrawal" toast and the contextual recovery UI.
 * PIN/OTP codes are the caller's too (the inline gate).
 */
const RECOVERABLE_CODES: ReadonlySet<string> = new Set([
  WITHDRAWAL_ERR.PENDING_WITHDRAWAL_EXISTS,
  WITHDRAWAL_ERR.INSUFFICIENT_AVAILABLE_QUANTITY,
]);

/**
 * Create a withdrawal. When `onBehalfClientId` is provided we POST to the
 * manager on-behalf-of endpoint; otherwise the client-self endpoint.
 */
export const useCreateWithdrawal = (onBehalfClientId?: string) => {
  const queryClient = useQueryClient();
  // A re-sent request (a dropped connection) isn't filed twice.
  const keys = useIdempotencyKeys();

  return useMutation({
    mutationFn: async (payload: CreateWithdrawalPayload) => {
      const key = keys.keyFor(payload);
      const { data } = onBehalfClientId
        ? await wmRoutes.createClientWithdrawal(onBehalfClientId, payload, key)
        : await withdrawalRoutes.create(payload, key);
      return data.responseData;
    },
    onSuccess: () => {
      keys.renew();
      // Filed for a client: the manager's withdrawals, transactions and
      // pending counts include it now.
      if (onBehalfClientId) invalidateWmStock(queryClient, onBehalfClientId);
    },
    onError: (error) => {
      // Suppress the generic toast for codes the caller surfaces inline —
      // step2's resume modal handles PENDING_WITHDRAWAL_EXISTS, and the
      // race-loser toast handles INSUFFICIENT_AVAILABLE_QUANTITY.
      const wErr = extractWithdrawalError(error);
      if (wErr?.code && RECOVERABLE_CODES.has(wErr.code)) return;
      if (extractSecurityError(error)) return;
      // The review step says to pick another receipt.
      if (errorCode(error) === API_ERR.RECEIPT_NOT_ACTIVE) return;
      // A coded refusal (e.g. STORAGE_FEE_POLICY_MISSING) titles itself.
      notifyError(error, "Could not create withdrawal");
    },
  });
};
