import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import {
  AcceptPledgePayload,
  AdminWarehouseLink,
  ApproveReleasePayload,
  AvailableWarehouse,
  CreateFinancierOrgPayload,
  CreateFinancierOrgResponse,
  CreateFinancierUserPayload,
  CreateFinancierUserResponse,
  CreatePledgePayload,
  CreateReleaseRequestPayload,
  FinancierDashboardSummary,
  FinancierMe,
  FinancierOrgAdminItem,
  FinancierOrgStatus,
  FinancierOtpResponse,
  FinancierSettings,
  FinancierSummary,
  FinancierUserAdminItem,
  ForceReleasePayload,
  ForceReleaseRecord,
  Lien,
  LienListParams,
  OnboardWarehousePayload,
  Pledge,
  PledgeListParams,
  ReceiptEncumbranceDetail,
  ReceiptValuation,
  UpdateFinancierOrgPayload,
  RejectPledgePayload,
  RejectReleasePayload,
  ReleaseRequest,
  ReleaseRequestListParams,
  RequestFinancierOtpPayload,
  UpdateFinancierSettingsPayload,
  WarehouseLink,
  WarehouseLinkStatus,
} from "../types/collateral";
import { ApiResponse, Paginated } from "../types/common";
import { withIdempotencyKey } from "../../lib/idempotency";

/**
 * Client-side collateral routes (/me/*).
 * Contract: docs/backend-spec-financier.md §2
 */
export const collateralRoutes = {
  receiptEncumbrance: (receiptId: string) =>
    api.get<ApiResponse<ReceiptEncumbranceDetail>>(
      `/me/receipts/${receiptId}/encumbrance`,
    ),

  receiptValuation: (receiptId: string) =>
    api.get<ApiResponse<ReceiptValuation>>(
      `/me/receipts/${receiptId}/valuation`,
    ),

  financiersForWarehouse: (warehouseId: string) =>
    api.get<ApiResponse<FinancierSummary[]>>("/me/financiers", {
      params: { warehouseId },
    }),

  createPledge: (data: CreatePledgePayload, idempotencyKey?: string) =>
    api.post<ApiResponse<Pledge>>(
      "/me/pledges",
      data,
      withIdempotencyKey(idempotencyKey),
    ),

  myPledges: (params?: PledgeListParams) =>
    api.get<ApiResponse<Paginated<Pledge>>>("/me/pledges", {
      params: sanitizeParams(params),
    }),

  /** One of the client's own pledges; anyone else's answers 404. */
  myPledge: (id: string) =>
    api.get<ApiResponse<Pledge>>(`/me/pledges/${encodeURIComponent(id)}`),

  cancelPledge: (id: string) =>
    api.post<ApiResponse<Pledge>>(`/me/pledges/${id}/cancel`),

  createReleaseRequest: (
    data: CreateReleaseRequestPayload,
    idempotencyKey?: string,
  ) =>
    api.post<ApiResponse<ReleaseRequest>>(
      "/me/release-requests",
      data,
      withIdempotencyKey(idempotencyKey),
    ),

  myReleaseRequests: (params?: ReleaseRequestListParams) =>
    api.get<ApiResponse<Paginated<ReleaseRequest>>>("/me/release-requests", {
      params: sanitizeParams(params),
    }),

  cancelReleaseRequest: (id: string) =>
    api.post<ApiResponse<ReleaseRequest>>(`/me/release-requests/${id}/cancel`),
};

/**
 * Financier-side routes (/financier/*). Org scoping is implicit server-side.
 * Contract: docs/backend-spec-financier.md §3
 */
export const financierRoutes = {
  /** Answers for a suspended bank too, so the app can explain it. */
  me: () => api.get<ApiResponse<FinancierMe>>("/financier/me"),

  dashboard: () =>
    api.get<ApiResponse<FinancierDashboardSummary>>("/financier/dashboard"),

  warehouses: (params?: { status?: string; page?: number; limit?: number }) =>
    api.get<ApiResponse<Paginated<WarehouseLink>>>("/financier/warehouses", {
      params: sanitizeParams(params),
    }),

  availableWarehouses: () =>
    api.get<ApiResponse<AvailableWarehouse[]>>(
      "/financier/warehouses/available",
    ),

  onboardWarehouse: (warehouseId: string, data: OnboardWarehousePayload) =>
    api.post<ApiResponse<WarehouseLink>>(
      `/financier/warehouses/${warehouseId}/onboard`,
      data,
    ),

  offboardWarehouse: (linkId: string) =>
    api.post<ApiResponse<WarehouseLink>>(
      `/financier/warehouse-links/${linkId}/offboard`,
    ),

  pledges: (params?: PledgeListParams) =>
    api.get<ApiResponse<Paginated<Pledge>>>("/financier/pledges", {
      params: sanitizeParams(params),
    }),

  pledgeDetail: (id: string) =>
    api.get<ApiResponse<Pledge>>(`/financier/pledges/${id}`),

  acceptPledge: (id: string, data: AcceptPledgePayload) =>
    api.post<ApiResponse<Pledge>>(`/financier/pledges/${id}/accept`, data),

  rejectPledge: (id: string, data: RejectPledgePayload) =>
    api.post<ApiResponse<Pledge>>(`/financier/pledges/${id}/reject`, data),

  liens: (params?: LienListParams) =>
    api.get<ApiResponse<Paginated<Lien>>>("/financier/liens", {
      params: sanitizeParams(params),
    }),

  lienDetail: (id: string) =>
    api.get<ApiResponse<Lien>>(`/financier/liens/${id}`),

  releaseRequests: (params?: ReleaseRequestListParams) =>
    api.get<ApiResponse<Paginated<ReleaseRequest>>>(
      "/financier/release-requests",
      { params: sanitizeParams(params) },
    ),

  releaseRequestDetail: (id: string) =>
    api.get<ApiResponse<ReleaseRequest>>(`/financier/release-requests/${id}`),

  approveReleaseRequest: (id: string, data: ApproveReleasePayload) =>
    api.post<ApiResponse<ReleaseRequest>>(
      `/financier/release-requests/${id}/approve`,
      data,
    ),

  rejectReleaseRequest: (id: string, data: RejectReleasePayload) =>
    api.post<ApiResponse<ReleaseRequest>>(
      `/financier/release-requests/${id}/reject`,
      data,
    ),

  requestOtp: (data: RequestFinancierOtpPayload) =>
    api.post<ApiResponse<FinancierOtpResponse>>("/financier/otp/request", data),

  settings: () =>
    api.get<ApiResponse<FinancierSettings>>("/financier/settings"),

  updateSettings: (data: UpdateFinancierSettingsPayload) =>
    api.patch<ApiResponse<FinancierSettings>>("/financier/settings", data),
};

/**
 * Tenant-admin collateral routes: financier provisioning (Q5) and
 * warehouse-onboarding approvals (Q3).
 * Contract: docs/backend-spec-financier.md §4
 */
export const adminFinancierRoutes = {
  create: (data: CreateFinancierOrgPayload) =>
    api.post<ApiResponse<CreateFinancierOrgResponse>>(
      "/admin/financiers",
      data,
    ),

  detail: (id: string) =>
    api.get<ApiResponse<FinancierOrgAdminItem>>(`/admin/financiers/${id}`),

  /** GLOBAL_ADMIN — complete or correct an institution's KYC after onboarding. */
  update: (id: string, data: UpdateFinancierOrgPayload) =>
    api.patch<ApiResponse<FinancierOrgAdminItem>>(
      `/admin/financiers/${id}`,
      data,
    ),

  users: (id: string) =>
    api.get<ApiResponse<FinancierUserAdminItem[]>>(
      `/admin/financiers/${id}/users`,
    ),

  createUser: (id: string, data: CreateFinancierUserPayload) =>
    api.post<ApiResponse<CreateFinancierUserResponse>>(
      `/admin/financiers/${id}/users`,
      data,
    ),

  list: (params?: {
    status?: FinancierOrgStatus;
    search?: string;
    page?: number;
    limit?: number;
  }) =>
    api.get<ApiResponse<Paginated<FinancierOrgAdminItem>>>(
      "/admin/financiers",
      { params: sanitizeParams(params) },
    ),

  suspend: (id: string) =>
    api.post<ApiResponse<FinancierOrgAdminItem>>(
      `/admin/financiers/${id}/suspend`,
    ),

  reactivate: (id: string) =>
    api.post<ApiResponse<FinancierOrgAdminItem>>(
      `/admin/financiers/${id}/reactivate`,
    ),

  /**
   * Terminate the institution's participation entirely (GLOBAL_ADMIN).
   * Distinct from `suspend`, which is a reversible pause: offboarding
   * closes the commercial relationship and is refused (409
   * ACTIVE_LIENS_EXIST) while the financier still holds collateral.
   */
  offboard: (id: string, data: { reason: string }) =>
    api.post<ApiResponse<FinancierOrgAdminItem>>(
      `/admin/financiers/${id}/offboard`,
      data,
    ),

  warehouseLinks: (params?: {
    status?: WarehouseLinkStatus;
    page?: number;
    limit?: number;
    /** One bank's links only (R-17). */
    financierOrgId?: string;
    search?: string;
  }) =>
    api.get<ApiResponse<Paginated<AdminWarehouseLink>>>(
      "/admin/warehouse-links",
      { params: sanitizeParams(params) },
    ),

  approveWarehouseLink: (id: string) =>
    api.post<ApiResponse<AdminWarehouseLink>>(
      `/admin/warehouse-links/${id}/approve`,
    ),

  rejectWarehouseLink: (id: string, data: { reason: string }) =>
    api.post<ApiResponse<AdminWarehouseLink>>(
      `/admin/warehouse-links/${id}/reject`,
      data,
    ),

  // GLOBAL_ADMIN only — court-order path.
  forceReleaseLien: (lienId: string, data: ForceReleasePayload) =>
    api.post<ApiResponse<ForceReleaseRecord>>(
      `/admin/liens/${lienId}/force-release`,
      data,
    ),

  forceReleaseDetail: (lienId: string) =>
    api.get<ApiResponse<{ forceRelease: ForceReleaseRecord | null }>>(
      `/admin/liens/${lienId}/force-release`,
    ),
};
