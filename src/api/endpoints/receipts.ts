import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  ReceiptListItem,
  ReceiptListParams,
  ReceiptListResponse,
  ReceiptStats,
} from "../types/receipts";

export const receiptRoutes = {
  list: (params?: ReceiptListParams) =>
    api.get<ApiResponse<ReceiptListResponse>>("/receipts", {
      params: sanitizeParams(params),
    }),

  stats: () => api.get<ApiResponse<ReceiptStats>>("/receipts/stats"),

  detail: (id: string) =>
    api.get<ApiResponse<ReceiptListItem>>(`/receipts/${id}`),

  pdf: (id: string) =>
    api.get<Blob>(`/receipts/${id}/pdf`, { responseType: "blob" }),

  download: (id: string) =>
    api.get<Blob>(`/receipts/${id}/download`, { responseType: "blob" }),
};
