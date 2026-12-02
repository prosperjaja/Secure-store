import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  ActivityTrendRange,
  ActivityTrendResponse,
  CommodityBreakdownPeriod,
  CommodityBreakdownResponse,
  DashboardSummary,
  SetupStatus,
} from "../types/dashboard";
import { WmDashboard } from "../types/wm";

export const dashboardRoutes = {
  /** Client view. */
  summary: () => api.get<ApiResponse<DashboardSummary>>("/dashboard/summary"),

  /**
   * Tenant-admin view. Now backed by WarehouseManagerService.getDashboard
   * with whScope=null (full-tenant), so the response mirrors the WM shape.
   */
  adminDashboard: () =>
    api.get<ApiResponse<WmDashboard>>("/dashboard/summary"),

  commodityBreakdown: (params?: { period?: CommodityBreakdownPeriod }) =>
    api.get<ApiResponse<CommodityBreakdownResponse>>(
      "/dashboard/commodity-breakdown",
      { params: sanitizeParams(params) }
    ),

  activityTrend: (params?: { range?: ActivityTrendRange }) =>
    api.get<ApiResponse<ActivityTrendResponse>>("/dashboard/activity-trend", {
      params: sanitizeParams(params),
    }),

  /** Tenant admins: what the organisation still has to set up, step by
   *  step, with what's missing (R-38). */
  setupStatus: () => api.get<ApiResponse<SetupStatus>>("/admin/setup-status"),
};
