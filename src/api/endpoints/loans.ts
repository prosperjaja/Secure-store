import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  CalculateLoanPayload,
  CreateLoanPayload,
  EditLoanPayload,
  EditLoanResponse,
  Financier,
  LoanCalculation,
  LoanDetail,
  LoanRecord,
  PledgeableReceipt,
  PledgeableReceiptsParams,
  RejectLoanPayload,
  RepayLoanPayload,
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

  // Admin-only (TENANT_ADMIN / GLOBAL_ADMIN).
  approve: (id: string) =>
    api.post<ApiResponse<LoanRecord>>(`/loans/${id}/approve`),

  reject: (id: string, data?: RejectLoanPayload) =>
    api.post<ApiResponse<LoanRecord>>(`/loans/${id}/reject`, data ?? {}),

  repay: (id: string, data?: RepayLoanPayload) =>
    api.post<ApiResponse<LoanRecord>>(`/loans/${id}/repay`, data ?? {}),

  /**
   * Edit a loan. State + role gating is server-side:
   *  - PENDING: amount / financierId / notes / editReason all editable;
   *    the server recomputes totalInterest, monthlyPayment, tenureMonths
   *    when amount or financier change.
   *  - APPROVED / ACTIVE (admin only): notes + editReason only.
   *  - REPAID / DEFAULTED / REJECTED / CANCELLED: 409 (terminal).
   */
  edit: (id: string, data: EditLoanPayload) =>
    api.patch<ApiResponse<EditLoanResponse>>(`/loans/${id}`, data),
};
