import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  CalculateWithdrawalPayload,
  CalculateWithdrawalResponse,
  ConfirmPaymentResponse,
  CreateWithdrawalPayload,
  CreateWithdrawalResponse,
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

  confirmPayment: (id: string) =>
    api.post<ApiResponse<ConfirmPaymentResponse>>(
      `/withdrawals/${id}/confirm-payment`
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
};
