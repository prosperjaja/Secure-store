import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  AssignWarehousesPayload,
  CreateManagerPayload,
  CreateManagerResponse,
  Manager,
  ManagerClientsParams,
  ManagerClientsResponse,
  ManagerListParams,
  ManagerListResponse,
  ManagerWarehouseRef,
  ResetPasswordResponse,
  UpdateManagerPayload,
} from "../types/managers";

export const managerRoutes = {
  list: (params?: ManagerListParams) =>
    api.get<ApiResponse<ManagerListResponse | Manager[]>>(
      "/admin/managers",
      { params: sanitizeParams(params) }
    ),

  detail: (id: string) =>
    api.get<ApiResponse<Manager>>(`/admin/managers/${id}`),

  create: (data: CreateManagerPayload) =>
    api.post<ApiResponse<CreateManagerResponse>>("/admin/managers", data),

  update: (id: string, data: UpdateManagerPayload) =>
    api.patch<ApiResponse<Manager>>(`/admin/managers/${id}`, data),

  activate: (id: string) =>
    api.post<ApiResponse<Manager>>(`/admin/managers/${id}/activate`),

  deactivate: (id: string) =>
    api.post<ApiResponse<Manager>>(`/admin/managers/${id}/deactivate`),

  suspend: (id: string) =>
    api.post<ApiResponse<Manager>>(`/admin/managers/${id}/suspend`),

  resetPassword: (id: string) =>
    api.post<ApiResponse<ResetPasswordResponse>>(
      `/admin/managers/${id}/reset-password`
    ),

  assignWarehouses: (id: string, data: AssignWarehousesPayload) =>
    api.post<ApiResponse<Manager>>(
      `/admin/managers/${id}/assign-warehouses`,
      data
    ),

  unassignWarehouse: (id: string, warehouseId: string) =>
    api.delete<ApiResponse<null>>(
      `/admin/managers/${id}/warehouses/${warehouseId}`
    ),

  warehouses: (id: string) =>
    api.get<ApiResponse<ManagerWarehouseRef[] | { data: ManagerWarehouseRef[] }>>(
      `/admin/managers/${id}/warehouses`
    ),

  clients: (id: string, params?: ManagerClientsParams) =>
    api.get<ApiResponse<ManagerClientsResponse | ManagerClientsResponse["data"]>>(
      `/admin/managers/${id}/clients`,
      { params: sanitizeParams(params) }
    ),
};
