import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  MeActivityTrendRange,
  MeActivityTrendResponse,
  MeDashboard,
  MeInventoryCommodity,
  MeInventoryWarehouse,
  MeTransactionDetail,
  MeTransactionListParams,
  MeTransactionListResponse,
  MeTransactionStats,
  MeTransactionType,
} from "../types/me";

export const meRoutes = {
  /** Warehouses where the client has eligible receipts. */
  inventoryWarehouses: () =>
    api.get<ApiResponse<MeInventoryWarehouse[]>>("/me/inventory/warehouses"),

  /** Commodities available to the client within a specific warehouse. */
  inventoryCommodities: (warehouseId: string) =>
    api.get<ApiResponse<MeInventoryCommodity[]>>(
      `/me/inventory/warehouses/${warehouseId}/commodities`
    ),

  /** Sophisticated client dashboard — cards + systemStatus. */
  dashboard: () => api.get<ApiResponse<MeDashboard>>("/me/dashboard"),

  /** Activity trend with day/month buckets, depending on range. */
  activityTrend: (params?: { range?: MeActivityTrendRange }) =>
    api.get<ApiResponse<MeActivityTrendResponse>>("/me/activity-trend", {
      params: sanitizeParams(params),
    }),

  /** Client-scoped transaction stats — the 4 cards above the table. */
  transactionStats: () =>
    api.get<ApiResponse<MeTransactionStats>>("/me/transactions/stats"),

  /** Client-scoped transaction list. Auto-scoped by the authenticated user. */
  transactions: (params?: MeTransactionListParams) =>
    api.get<ApiResponse<MeTransactionListResponse>>("/me/transactions", {
      params: sanitizeParams(params),
    }),

  /**
   * Row-level transaction detail. `type` is the upper-snake transaction kind
   * (DEPOSIT / WITHDRAWAL / LOAN / PLEDGE / TRADE) and `id` is the row id
   * from the list endpoint.
   */
  transactionDetail: (type: MeTransactionType | string, id: string) =>
    api.get<ApiResponse<MeTransactionDetail>>(`/me/transactions/${type}/${id}`),
};
