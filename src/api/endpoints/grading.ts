import { api } from "../../lib/axios-config";
import { ApiResponse } from "../types/common";
import {
  ApplyToWarehousesPayload,
  CreateGradingCommodityPayload,
  CreateGradingParameterPayload,
  UpdateGradingCommodityPayload,
  GradingCommodity,
  GradingParameter,
  ScoreGradingPayload,
  ScoreGradingResponse,
  UpdateGradingParameterPayload,
} from "../types/grading";

export const gradingRoutes = {
  listCommodities: () =>
    api.get<ApiResponse<GradingCommodity[]>>("/admin/grading/commodities"),

  createCommodity: (data: CreateGradingCommodityPayload) =>
    api.post<ApiResponse<GradingCommodity>>("/admin/grading/commodities", data),

  updateCommodity: (id: string, data: UpdateGradingCommodityPayload) =>
    api.patch<ApiResponse<GradingCommodity>>(
      `/admin/grading/commodities/${id}`,
      data
    ),

  parameters: (commodityId: string) =>
    api.get<ApiResponse<GradingParameter[]>>(
      `/admin/grading/commodities/${commodityId}/parameters`
    ),

  addParameter: (commodityId: string, data: CreateGradingParameterPayload) =>
    api.post<ApiResponse<GradingParameter>>(
      `/admin/grading/commodities/${commodityId}/parameters`,
      data
    ),

  updateParameter: (parameterId: string, data: UpdateGradingParameterPayload) =>
    api.patch<ApiResponse<GradingParameter>>(
      `/admin/grading/parameters/${parameterId}`,
      data
    ),

  deleteParameter: (parameterId: string) =>
    api.delete<ApiResponse<null>>(
      `/admin/grading/parameters/${parameterId}`
    ),

  applyToWarehouses: (data: ApplyToWarehousesPayload) =>
    api.post<ApiResponse<null>>("/admin/grading/apply-to-warehouses", data),

  score: (data: ScoreGradingPayload) =>
    api.post<ApiResponse<ScoreGradingResponse>>("/admin/grading/score", data),
};
