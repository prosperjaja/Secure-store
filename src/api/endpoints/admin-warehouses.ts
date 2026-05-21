import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  AdminWarehouse,
  AdminWarehouseDetail,
  AdminWarehouseListParams,
  AdminWarehouseListResponse,
  AdminWarehouseReceipt,
  AdminWarehouseReceiptsParams,
  AdminWarehouseReceiptsResponse,
  AssignWarehouseManagersPayload,
  CreateAdminWarehousePayload,
  LinkWarehouseCommodityPayload,
  UpdateAdminWarehousePayload,
  WarehouseManagerAssignment,
  WarehouseManagerRef,
} from "../types/admin-warehouses";

export const adminWarehouseRoutes = {
  list: (params?: AdminWarehouseListParams) =>
    api.get<ApiResponse<AdminWarehouseListResponse | AdminWarehouse[]>>(
      "/admin/warehouses",
      { params: sanitizeParams(params) }
    ),

  detail: (id: string) =>
    api.get<ApiResponse<AdminWarehouseDetail>>(`/admin/warehouses/${id}`),

  create: (data: CreateAdminWarehousePayload) =>
    api.post<ApiResponse<AdminWarehouseDetail>>("/admin/warehouses", data),

  update: (id: string, data: UpdateAdminWarehousePayload) =>
    api.patch<ApiResponse<AdminWarehouseDetail>>(
      `/admin/warehouses/${id}`,
      data
    ),

  assignManagers: (id: string, data: AssignWarehouseManagersPayload) =>
    api.post<ApiResponse<AdminWarehouseDetail>>(
      `/admin/warehouses/${id}/assign-managers`,
      data
    ),

  linkCommodity: (id: string, data: LinkWarehouseCommodityPayload) =>
    api.post<ApiResponse<AdminWarehouseDetail>>(
      `/admin/warehouses/${id}/commodities`,
      data
    ),

  unlinkCommodity: (id: string, commodityId: string) =>
    api.delete<ApiResponse<null>>(
      `/admin/warehouses/${id}/commodities/${commodityId}`
    ),

  managers: (id: string) =>
    api.get<
      ApiResponse<
        | WarehouseManagerRef[]
        | WarehouseManagerAssignment[]
        | { data: WarehouseManagerRef[] | WarehouseManagerAssignment[] }
      >
    >(`/admin/warehouses/${id}/managers`),

  receipts: (id: string, params?: AdminWarehouseReceiptsParams) =>
    api.get<
      ApiResponse<AdminWarehouseReceiptsResponse | AdminWarehouseReceipt[]>
    >(`/admin/warehouses/${id}/receipts`, {
      params: sanitizeParams(params),
    }),
};
