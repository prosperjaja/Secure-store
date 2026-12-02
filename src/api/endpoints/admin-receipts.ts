import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  AdminReceipt,
  AdminReceiptListParams,
  AdminReceiptListResponse,
  AdminReceiptStatsResponse,
  ApproveReceiptPayload,
  PendingApprovalsParams,
  RejectReceiptPayload,
} from "../types/admin-receipts";
import {
  EditDepositPayload,
  EditDepositResponse,
} from "../types/wm";

export const adminReceiptRoutes = {
  list: (params?: AdminReceiptListParams) =>
    api.get<ApiResponse<AdminReceiptListResponse | AdminReceipt[]>>(
      "/admin/receipts",
      { params: sanitizeParams(params) }
    ),

  detail: (id: string) =>
    api.get<ApiResponse<AdminReceipt>>(`/admin/receipts/${id}`),

  approve: (id: string, data: ApproveReceiptPayload) =>
    api.post<ApiResponse<AdminReceipt>>(`/admin/receipts/${id}/approve`, data),

  reject: (id: string, data: RejectReceiptPayload) =>
    api.post<ApiResponse<AdminReceipt>>(`/admin/receipts/${id}/reject`, data),

  /** Only what a tenant admin acts on (deposits, and withdrawals and loans
   *  holding goods), oldest first, a page at a time (B-19). */
  pendingApprovals: (params?: PendingApprovalsParams) =>
    api.get<ApiResponse<AdminReceiptListResponse>>(
      "/admin/receipts/pending-approvals",
      { params: sanitizeParams(params) }
    ),

  stats: () =>
    api.get<ApiResponse<AdminReceiptStatsResponse>>("/admin/receipts/stats"),

  /**
   * TA-side deposit edit. Same body as the WM endpoint, allowed in more
   * states with field restrictions (only `grade` / `measurements` /
   * `dateOfDeposit` / `editReason` on ACTIVE receipts; everything on
   * PENDING_APPROVAL). HELD_* / SPLIT / terminal states 409.
   */
  editDeposit: (receiptId: string, data: EditDepositPayload) =>
    api.patch<ApiResponse<EditDepositResponse>>(
      `/admin/receipts/${receiptId}/deposit-edit`,
      data
    ),
};
