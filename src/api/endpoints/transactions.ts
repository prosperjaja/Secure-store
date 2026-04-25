import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  TransactionListParams,
  TransactionListResponse,
  TransactionRow,
} from "../types/transactions";

export const transactionRoutes = {
  list: (params?: TransactionListParams) =>
    api.get<ApiResponse<TransactionListResponse>>("/transactions", {
      params: sanitizeParams(params),
    }),

  detail: (id: string) =>
    api.get<ApiResponse<TransactionRow>>(`/transactions/${id}`),

  export: (params?: {
    format?: "csv" | "xlsx";
    from?: string;
    to?: string;
  }) =>
    api.get<Blob>("/transactions/export", {
      params: sanitizeParams(params),
      responseType: "blob",
    }),
};
