import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  ClientCommodity,
  CommodityOverview,
  CommodityReceiptsParams,
  CommodityReceiptsResponse,
} from "../types/commodities";

export const commodityRoutes = {
  mine: () => api.get<ApiResponse<ClientCommodity[]>>("/commodities/mine"),

  overview: (id: string) =>
    api.get<ApiResponse<CommodityOverview>>(`/commodities/${id}/overview`),

  receipts: (id: string, params?: CommodityReceiptsParams) =>
    api.get<ApiResponse<CommodityReceiptsResponse>>(
      `/commodities/${id}/receipts`,
      { params: sanitizeParams(params) }
    ),

  export: (id: string, params?: { format?: "csv" | "xlsx" }) =>
    api.get<Blob>(`/commodities/${id}/export`, {
      params: sanitizeParams(params),
      responseType: "blob",
    }),
};
