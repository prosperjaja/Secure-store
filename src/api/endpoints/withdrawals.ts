import { api } from "../../lib/axios-config";
import { ApiResponse } from "../types/common";
import {
  CalculateWithdrawalPayload,
  CalculateWithdrawalResponse,
  ConfirmPaymentResponse,
  CreateWithdrawalPayload,
  CreateWithdrawalResponse,
  EligibleReceipt,
  WithdrawalDetail,
  WithdrawalPrefill,
} from "../types/withdrawals";

export const withdrawalRoutes = {
  eligibleReceipts: () =>
    api.get<ApiResponse<EligibleReceipt[]>>("/withdrawals/eligible-receipts"),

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

  summaryPdf: (id: string) =>
    api.get<Blob>(`/withdrawals/${id}/summary.pdf`, { responseType: "blob" }),
};
