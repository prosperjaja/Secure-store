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
};
