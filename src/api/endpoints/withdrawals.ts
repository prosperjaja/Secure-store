import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  CalculateWithdrawalPayload,
  CalculateWithdrawalResponse,
  ConfirmPaymentPayload,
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

  create: (data: CreateWithdrawalPayload) =>
    api.post<ApiResponse<CreateWithdrawalResponse>>("/withdrawals", data),

  /**
   * Gated for the WM on-behalf flow — the body carries the OTP the WM read
   * back from the client. Client-self callers pass an empty body and the
   * backend's gate is a no-op.
   */
  confirmPayment: (id: string, data?: ConfirmPaymentPayload) =>
    api.post<ApiResponse<ConfirmPaymentResponse>>(
      `/withdrawals/${id}/confirm-payment`,
      data ?? {}
    ),

  detail: (id: string) =>
    api.get<ApiResponse<WithdrawalDetail>>(`/withdrawals/${id}`),

  /**
   * Live fee preview before dispatch. Returns the provisional fees on the
   * row alongside what would be billed if dispatch fired right now (so the
   * WM can show the client the storage that's accrued since the request).
   */
  feeQuote: (id: string) =>
    api.get<ApiResponse<WithdrawalFeeQuoteResponse>>(
      `/withdrawals/${id}/fee-quote`
    ),

  summaryPdf: (id: string) =>
    api.get<Blob>(`/withdrawals/${id}/summary.pdf`, { responseType: "blob" }),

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
