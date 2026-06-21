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
  ResetWarehousePasswordResponse,
  SetWarehouseCredentialsPayload,
  SetWarehouseCredentialsResponse,
  UpdateAdminWarehousePayload,
  WarehouseLinkedCommodity,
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

  /**
   * GET mirror of the link/unlink endpoints — returns the flat list of
   * commodities currently linked to this warehouse. Matches the same
   * pattern as `/admin/warehouses/:id/receipts` and
   * `/admin/warehouses/:id/managers`. The response shares all the field
   * names of the tenant-wide list (`/admin/grading/commodities`) so the
   * same row/card component renders either source unchanged, plus
   * `linkedAt` / `legacyStorageFeePerUnit` extras. Returns `[]` when
   * nothing is linked.
   */
  commodities: (id: string) =>
    api.get<ApiResponse<WarehouseLinkedCommodity[]>>(
      `/admin/warehouses/${id}/commodities`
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

  /**
   * Sets or rotates the warehouse's shared sign-in credentials. The
   * `initialPassword` in the response is shown ONCE — the FE has to make
   * sure the TA copies it before dismissing the reveal modal.
   */
  setCredentials: (id: string, data: SetWarehouseCredentialsPayload) =>
    api.patch<ApiResponse<SetWarehouseCredentialsResponse>>(
      `/admin/warehouses/${id}/credentials`,
      data
    ),

  /** Out-of-band rotation when the prior team's credential may have leaked. */
  resetCredentialsPassword: (id: string) =>
    api.post<ApiResponse<ResetWarehousePasswordResponse>>(
      `/admin/warehouses/${id}/credentials/reset-password`
    ),
};
