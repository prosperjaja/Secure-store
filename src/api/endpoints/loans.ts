import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  CalculateLoanPayload,
  CreateLoanPayload,
  Financier,
  LoanCalculation,
  LoanDetail,
  LoanRecord,
  PledgeableReceipt,
  PledgeableReceiptsParams,
} from "../types/loans";

export const loanRoutes = {
  financiers: () => api.get<ApiResponse<Financier[]>>("/loans/financiers"),

  pledgeableReceipts: (params?: PledgeableReceiptsParams) =>
    api.get<ApiResponse<PledgeableReceipt[]>>("/loans/pledgeable-receipts", {
      params: sanitizeParams(params),
    }),

  calculate: (data: CalculateLoanPayload) =>
    api.post<ApiResponse<LoanCalculation>>("/loans/calculate", data),

  create: (data: CreateLoanPayload) =>
    api.post<ApiResponse<LoanRecord>>("/loans", data),

  detail: (id: string) => api.get<ApiResponse<LoanDetail>>(`/loans/${id}`),
};
