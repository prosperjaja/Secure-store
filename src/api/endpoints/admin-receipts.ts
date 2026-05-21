import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  AdminReceipt,
  AdminReceiptListParams,
  AdminReceiptListResponse,
  ApproveReceiptPayload,
  RejectReceiptPayload,
} from "../types/admin-receipts";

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

  pendingApprovals: () =>
    api.get<ApiResponse<AdminReceipt[] | { data: AdminReceipt[] }>>(
      "/admin/receipts/pending-approvals"
    ),
};
