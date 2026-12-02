import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  CalculateWithdrawalPayload,
  CalculateWithdrawalResponse,
  CancelWithdrawalPayload,
  ConfirmPaymentResponse,
  CreateWithdrawalPayload,
  CreateWithdrawalResponse,
  EditWithdrawalPayload,
  EditWithdrawalResponse,
  EligibleReceipt,
  EligibleReceiptsParams,
  RejectWithdrawalPayload,
  WithdrawalDetail,
  WithdrawalFeeQuoteResponse,
  WithdrawalPrefill,
  WithdrawalRecord,
} from "../types/withdrawals";
import { withIdempotencyKey } from "../../lib/idempotency";

export const withdrawalRoutes = {
  eligibleReceipts: (params?: EligibleReceiptsParams) =>
    api.get<ApiResponse<EligibleReceipt[]>>("/withdrawals/eligible-receipts", {
      params: sanitizeParams(params),
    }),

  prefill: (receiptId: string) =>
    api.get<ApiResponse<WithdrawalPrefill>>(
      `/withdrawals/receipts/${receiptId}/prefill`
    ),

  calculate: (data: CalculateWithdrawalPayload) =>
    api.post<ApiResponse<CalculateWithdrawalResponse>>(
      "/withdrawals/calculate",
      data
    ),

  create: (data: CreateWithdrawalPayload, idempotencyKey?: string) =>
    api.post<ApiResponse<CreateWithdrawalResponse>>(
      "/withdrawals",
      data,
      withIdempotencyKey(idempotencyKey),
    ),

  /**
   * Records the payment and locks the fee (`paidAmount`, `paidAt`,
   * `feeLockedThrough`). No code: the client confirmed the withdrawal when
   * it was filed, even when a manager filed it for them (batch 2B).
   */
  confirmPayment: (id: string) =>
    api.post<ApiResponse<ConfirmPaymentResponse>>(
      `/withdrawals/${id}/confirm-payment`,
      {}
    ),

  /** Cancel before payment is confirmed (the client, a tenant admin, or an
   *  assigned manager). After payment it's 409; an admin rejects instead. */
  cancel: (id: string, data?: CancelWithdrawalPayload) =>
    api.post<ApiResponse<WithdrawalRecord>>(
      `/withdrawals/${id}/cancel`,
      data ?? {}
    ),

  detail: (id: string) =>
    api.get<ApiResponse<WithdrawalDetail>>(`/withdrawals/${id}`),

  /**
   * What dispatching right now would charge: the locked fee, plus a late
   * fee when the goods leave after the paid-for period (`delta`).
   */
  feeQuote: (id: string) =>
    api.get<ApiResponse<WithdrawalFeeQuoteResponse>>(
      `/withdrawals/${id}/fee-quote`
    ),


  /**
   * TA approves a withdrawal that already has the client's payment
   * confirmed (status === PAID_PENDING_APPROVAL). The ledger transitions
   * the held node's approvalStatus PENDING → APPROVED as part of the same
   * flow — so the FE no longer needs to call the receipt-approve endpoint
   * for HELD_WITHDRAWAL rows.
   */
  approve: (id: string) =>
    api.post<ApiResponse<WithdrawalRecord>>(`/withdrawals/${id}/approve`),

  /** TA rejects a withdrawal — optional reason is propagated to the client. */
  reject: (id: string, data?: RejectWithdrawalPayload) =>
    api.post<ApiResponse<WithdrawalRecord>>(
      `/withdrawals/${id}/reject`,
      data ?? {}
    ),

  /**
   * Edit reason / plannedDate / editReason on an in-flight withdrawal.
   * State + role gating is enforced server-side: non-admin (owning client
   * or assigned WM) can only edit PENDING_PAYMENT; admin can edit through
   * APPROVED. Terminal states 409 across the board.
   */
  edit: (id: string, data: EditWithdrawalPayload) =>
    api.patch<ApiResponse<EditWithdrawalResponse>>(
      `/withdrawals/${id}`,
      data
    ),
};
