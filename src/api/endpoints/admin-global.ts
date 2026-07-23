import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import {
  AdminUserRecord,
  CreateTenantPayload,
  CreateTenantResponse,
  GlobalOverview,
  NetworkTrendPoint,
  NetworkWarehouseItem,
  NetworkWarehouseListParams,
  SystemActivityItem,
  SystemActivityParams,
  TenantAdminItem,
  TenantDetail,
  TenantDistributionItem,
  TenantListParams,
  TenantManagerItem,
  TenantWarehouseItem,
} from "../types/admin-global";
import { ApiResponse, Paginated } from "../types/common";

/**
 * Global Admin surface. Every route here is GLOBAL_ADMIN-only.
 * Contract: docs/backend-spec-global-admin.md
 */
export const adminGlobalRoutes = {
  /* ── Tenants (institutions) ── */
  tenants: (params?: TenantListParams) =>
    api.get<ApiResponse<Paginated<TenantAdminItem>>>("/admin/tenants", {
      params: sanitizeParams(params),
    }),

  /** Creates the org + its first Tenant Admin; returns one-time credentials. */
  createTenant: (data: CreateTenantPayload) =>
    api.post<ApiResponse<CreateTenantResponse>>("/admin/tenants", data),

  tenantDetail: (id: string) =>
    api.get<ApiResponse<TenantDetail>>(`/admin/tenants/${id}`),

  suspendTenant: (id: string, data?: { reason?: string }) =>
    api.post<ApiResponse<TenantAdminItem>>(
      `/admin/tenants/${id}/suspend`,
      data ?? {},
    ),

  reactivateTenant: (id: string) =>
    api.post<ApiResponse<TenantAdminItem>>(`/admin/tenants/${id}/reactivate`),

  /** Warehouse managers employed by the tenant — read-only for the GA. */
  tenantManagers: (id: string) =>
    api.get<ApiResponse<TenantManagerItem[]>>(`/admin/tenants/${id}/managers`),

  tenantWarehouses: (id: string) =>
    api.get<ApiResponse<TenantWarehouseItem[]>>(
      `/admin/tenants/${id}/warehouses`,
    ),

  /* ── People (person-level suspension) ── */

  /**
   * Disable an individual account across any role. Distinct from tenant
   * suspension: this targets the person, not the organisation. Refused with
   * `CANNOT_DISABLE_SELF` when the caller targets their own account.
   */
  disableUser: (userId: string, data?: { reason?: string }) =>
    api.post<ApiResponse<AdminUserRecord>>(
      `/admin/users/${userId}/disable`,
      data ?? {},
    ),

  enableUser: (userId: string) =>
    api.post<ApiResponse<AdminUserRecord>>(`/admin/users/${userId}/enable`),

  /* ── Platform overview ── */
  overview: () => api.get<ApiResponse<GlobalOverview>>("/admin/overview"),

  trend: (days = 30) =>
    api.get<ApiResponse<NetworkTrendPoint[]>>("/admin/overview/trend", {
      params: { days },
    }),

  distribution: () =>
    api.get<ApiResponse<TenantDistributionItem[]>>(
      "/admin/overview/distribution",
    ),

  /* ── Network (cross-tenant warehouses) ── */
  networkWarehouses: (params?: NetworkWarehouseListParams) =>
    api.get<ApiResponse<Paginated<NetworkWarehouseItem>>>(
      "/admin/network/warehouses",
      { params: sanitizeParams(params) },
    ),

  /* ── System activity / audit ── */
  activity: (params?: SystemActivityParams) =>
    api.get<ApiResponse<Paginated<SystemActivityItem>>>("/admin/activity", {
      params: sanitizeParams(params),
    }),
};
