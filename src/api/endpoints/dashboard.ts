import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  ActivityTrendRange,
  ActivityTrendResponse,
  CommodityBreakdownPeriod,
  CommodityBreakdownResponse,
  DashboardSummary,
} from "../types/dashboard";

export const dashboardRoutes = {
  summary: () => api.get<ApiResponse<DashboardSummary>>("/dashboard/summary"),

  commodityBreakdown: (params?: { period?: CommodityBreakdownPeriod }) =>
    api.get<ApiResponse<CommodityBreakdownResponse>>(
      "/dashboard/commodity-breakdown",
      { params: sanitizeParams(params) }
    ),

  activityTrend: (params?: { range?: ActivityTrendRange }) =>
    api.get<ApiResponse<ActivityTrendResponse>>("/dashboard/activity-trend", {
      params: sanitizeParams(params),
    }),
};
