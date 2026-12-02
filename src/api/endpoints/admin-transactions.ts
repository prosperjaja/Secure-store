import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  AdminTransactionListParams,
  AdminTransactionListResponse,
} from "../types/admin-transactions";

export const adminTransactionRoutes = {
  list: (params?: AdminTransactionListParams) =>
    api.get<ApiResponse<AdminTransactionListResponse>>("/admin/transactions", {
      params: sanitizeParams(params),
    }),

  /** Every matching row as a real CSV file, with unit and warehouse
   *  columns (batch 2D). */
  exportCsv: (
    params?: Pick<
      AdminTransactionListParams,
      "type" | "warehouseId" | "from" | "to" | "search"
    >
  ) =>
    api.get<Blob>("/admin/transactions/export", {
      params: sanitizeParams({ ...params, format: "csv" }),
      responseType: "blob",
    }),
};
