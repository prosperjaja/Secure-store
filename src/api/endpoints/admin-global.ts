import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import {
  AddTenantAdminPayload,
  AddTenantAdminResponse,
  AdminUserRecord,
  CreateTenantPayload,
  CreateTenantResponse,
  GlobalOverview,
  NetworkTrendPoint,
  NetworkWarehouseItem,
  NetworkWarehouseListParams,
  PasswordResetSent,
  SystemActivityItem,
  SystemActivityParams,
  TenantAdminItem,
  TenantDetail,
  TenantDistributionItem,
  TenantListParams,
  TenantManagerItem,
  TenantWarehouseItem,
  UpdateContactEmailPayload,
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

  /** Creates the org + its first Tenant Admin, who gets an emailed link to
   *  set their password; returns their sign-in email and where it went. */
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

  /**
   * Recovery: another tenant admin for an organisation whose only admin
   * left or whose first admin's email was wrong. The link to set their
   * password goes to `email`; returns their sign-in email and where the
   * link went. Audited.
   */
  addTenantAdmin: (id: string, data: AddTenantAdminPayload) =>
    api.post<ApiResponse<AddTenantAdminResponse>>(
      `/admin/tenants/${id}/admins`,
      data,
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

  /**
   * Email the user a link to set their password, at their contact email:
   * the standard reset link, or a new invite if they've never signed in. A
   * disabled account is refused with 400 `USER_INACTIVE`: enable it first.
   * Audited.
   */
  sendPasswordReset: (userId: string) =>
    api.post<ApiResponse<PasswordResetSent>>(
      `/admin/users/${userId}/password-reset`,
    ),

  /** Correct where reset links, codes and notices go. The sign-in email
   *  doesn't change. Audited. */
  updateContactEmail: (userId: string, data: UpdateContactEmailPayload) =>
    api.patch<ApiResponse<AdminUserRecord>>(
      `/admin/users/${userId}/contact-email`,
      data,
    ),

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
