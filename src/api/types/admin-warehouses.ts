/**
 * Tenant-admin warehouse listing types.
 * Mirrors GET /store/v1/admin/warehouses.
 */

export type AdminWarehouseStatus = "ACTIVE" | "INACTIVE" | "MAINTENANCE";

export interface AdminWarehouseManagerAssignment {
  id?: string;
  managerId?: string;
  managerName?: string;
  [key: string]: unknown;
}

export interface AdminWarehouse {
  id: string;
  name: string;
  code?: string | null;
  location?: string | null;
  address?: string | null;
  state?: string | null;
  type?: string | null;
  status: AdminWarehouseStatus;
  capacityMt?: number | null;
  tenantId?: string;
  managerAssignments?: AdminWarehouseManagerAssignment[];
  _count?: { receipts?: number; [key: string]: unknown };
  createdAt?: string;
  updatedAt?: string;
  /** Desk sign-in fields. Only the tenant admin's own
   *  `GET /admin/warehouses/:id` carries them. */
  email?: string | null;
  mustChangePassword?: boolean;
  passwordSetAt?: string | null;
}

export interface AdminWarehouseMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

export interface AdminWarehouseStats {
  totalWarehouses?: number;
  totalCapacityMt?: number;
  totalUtilizationMt?: number;
  [key: string]: unknown;
}

export interface AdminWarehouseListParams {
  status?: AdminWarehouseStatus;
  search?: string;
  page?: string | number;
  limit?: string | number;
}

/**
 * Raw API shape — list is under `data`, pagination under `meta`.
 */
export interface AdminWarehouseListResponse {
  data: AdminWarehouse[];
  meta?: AdminWarehouseMeta;
  stats?: AdminWarehouseStats;
}

export const ADMIN_WAREHOUSE_STATUS_LABELS: Record<
  AdminWarehouseStatus,
  string
> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  MAINTENANCE: "Maintenance",
};

/* ────────────── Warehouse type enum ────────────── */

export type WarehouseType =
  | "DRY_GOODS"
  | "COLD_STORAGE"
  | "GRAIN_SILO"
  | "BONDED"
  | "DISTRIBUTION";

export const WAREHOUSE_TYPE_LABELS: Record<WarehouseType, string> = {
  DRY_GOODS: "Dry Goods",
  COLD_STORAGE: "Cold Storage",
  GRAIN_SILO: "Grain Silo",
  BONDED: "Bonded",
  DISTRIBUTION: "Distribution",
};

/* ────────────── Detail / relations / receipts ────────────── */

export interface WarehouseManagerRef {
  id: string;
  managerCode?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  status?: string | null;
  profilePhotoUrl?: string | null;
}

export interface WarehouseManagerAssignment {
  id?: string;
  managerId?: string;
  warehouseId?: string;
  assignedAt?: string;
  unassignedAt?: string | null;
  manager?: WarehouseManagerRef;
  [key: string]: unknown;
}

export interface WarehouseCommodityRef {
  id: string;
  name: string;
  code?: string | null;
  unitOfMeasure?: string | null;
}

/**
 * Row returned by `GET /admin/warehouses/:id/commodities` — same field
 * names as the tenant-wide grading list (so the existing commodity
 * row/card component can render either response with no remapping),
 * plus two link-specific extras:
 *
 *  - `linkedAt`: timestamp the commodity was attached to this warehouse.
 *    Useful for "added X days ago" copy; safe to ignore.
 *  - `legacyStorageFeePerUnit`: the old per-link fee column. Kept for
 *    backward-compat with rows that pre-date the StorageFeePolicy
 *    rollout; the canonical storage fee resolves via the policy
 *    fallback chain (warehouse → commodity → tenant default) elsewhere.
 */
export interface WarehouseLinkedCommodity extends WarehouseCommodityRef {
  description?: string | null;
  standardBagWeightKg?: number | null;
  gradingLogic?: string | null;
  numberOfGrades?: number | null;
  linkedAt?: string | null;
  legacyStorageFeePerUnit?: number | null;
}

export interface WarehouseCommodityLink {
  id?: string;
  commodityId?: string;
  warehouseId?: string;
  linkedAt?: string;
  commodity?: WarehouseCommodityRef;
  [key: string]: unknown;
}

export interface AdminWarehouseSummary {
  totalClients?: number;
  totalCommodity?: number;
  totalCommodityMt?: number;
  totalReceipts?: number;
  totalStorageFee?: number;
  currency?: string;
  [key: string]: unknown;
}

export interface AdminWarehouseDetail extends AdminWarehouse {
  summary?: AdminWarehouseSummary;
  managers?: WarehouseManagerRef[];
  managerAssignments?: WarehouseManagerAssignment[];
  commodities?: WarehouseCommodityRef[];
  warehouseCommodities?: WarehouseCommodityLink[];
  recentReceipts?: AdminWarehouseReceipt[];
}

export interface CreateAdminWarehousePayload {
  name: string;
  /** Required on create (BE `CreateWarehouseDto`). */
  location: string;
  code: string;
  type?: WarehouseType;
  state?: string;
  address?: string;
  capacityMt?: number;
  commodityIds?: string[];
  managerIds?: string[];
}

/** `managerIds` and `commodityIds` only ever add: removal goes through
 *  `DELETE /admin/managers/:id/warehouses/:warehouseId` and
 *  `DELETE /admin/warehouses/:id/commodities/:commodityId`. */
export type UpdateAdminWarehousePayload = Partial<CreateAdminWarehousePayload>;

/** Field limits from the BE warehouse DTOs. */
export const WAREHOUSE_FIELD_MAX = {
  name: 120,
  location: 200,
  code: 40,
  state: 80,
  address: 300,
} as const;

export interface AssignWarehouseManagersPayload {
  managerIds: string[];
}

export interface LinkWarehouseCommodityPayload {
  commodityId: string;
}

/* ────────────── Warehouse credentials (shared login) ────────────── */

/**
 * `PATCH /admin/warehouses/:id/credentials` — sets or rotates the shared
 * email/password the WMs use to sign into this warehouse. Password is
 * optional; if omitted, the server generates a strong one and returns it
 * in the response (the only time the FE ever sees the plaintext).
 */
export interface SetWarehouseCredentialsPayload {
  email: string;
  password?: string;
}

export interface WarehouseCredentialsReveal {
  email: string;
  initialPassword: string;
  /** `${FRONTEND_URL}/warehouse-sign-in`, where the desk signs in. */
  loginUrl?: string;
}

export interface SetWarehouseCredentialsResponse {
  success?: boolean;
  message?: string;
  credentials: WarehouseCredentialsReveal;
}

export type ResetWarehousePasswordResponse = SetWarehouseCredentialsResponse;

/* ────────────── Receipts (warehouse-scoped) ────────────── */

export type WarehouseReceiptStatus =
  | "ACTIVE"
  | "PLEDGED"
  | "LIEN"
  | "WITHDRAWN"
  | "PARTIALLY_WITHDRAWN"
  | "TRADED"
  | "CANCELLED"
  | "EXPIRED";

export type WarehouseReceiptApprovalStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED";

export interface AdminWarehouseReceipt {
  id: string;
  receiptNumber?: string;
  clientId?: string;
  clientName?: string;
  client?: { id?: string; firstName?: string; lastName?: string; name?: string };
  commodityId?: string;
  commodityName?: string;
  commodity?: { id?: string; name?: string; code?: string };
  weightMt?: number;
  quantity?: number;
  unit?: string;
  depositDate?: string;
  storageFee?: number;
  currency?: string;
  status?: WarehouseReceiptStatus | string;
  approvalStatus?: WarehouseReceiptApprovalStatus | string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export interface AdminWarehouseReceiptsParams {
  status?: WarehouseReceiptStatus | string;
  approvalStatus?: WarehouseReceiptApprovalStatus | string;
  page?: string | number;
  limit?: string | number;
}

export interface AdminWarehouseReceiptsResponse {
  data: AdminWarehouseReceipt[];
  meta?: AdminWarehouseMeta;
}

export const WAREHOUSE_RECEIPT_STATUS_LABELS: Record<
  WarehouseReceiptStatus,
  string
> = {
  ACTIVE: "Active",
  PLEDGED: "Pledged",
  LIEN: "Lien",
  WITHDRAWN: "Withdrawn",
  PARTIALLY_WITHDRAWN: "Partially Withdrawn",
  TRADED: "Traded",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
};

export const WAREHOUSE_RECEIPT_APPROVAL_STATUS_LABELS: Record<
  WarehouseReceiptApprovalStatus,
  string
> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

/* ────────────── Helpers ────────────── */

/**
 * Where the desk's shared sign-in stands. `mustChangePassword` defaults to
 * true, so it only means "change pending" once credentials exist; any
 * roster change or credential reset sets it again.
 */
export type DeskPasswordState = "not-set-up" | "change-pending" | "active";

export const deskPasswordState = (
  w?: Pick<AdminWarehouse, "email" | "mustChangePassword"> | null
): DeskPasswordState | null => {
  if (!w || (w.email === undefined && w.mustChangePassword === undefined)) {
    return null;
  }
  if (!w.email) return "not-set-up";
  return w.mustChangePassword ? "change-pending" : "active";
};

export const warehouseManagerName = (m?: WarehouseManagerRef | null): string =>
  [m?.firstName, m?.lastName]
    .filter((s): s is string => Boolean(s && s.trim()))
    .join(" ")
    .trim();

export const warehouseAssignedManagers = (
  w: AdminWarehouseDetail | AdminWarehouse
): WarehouseManagerRef[] => {
  if (Array.isArray((w as AdminWarehouseDetail).managers)) {
    return (w as AdminWarehouseDetail).managers ?? [];
  }
  if (Array.isArray((w as AdminWarehouseDetail).managerAssignments)) {
    return ((w as AdminWarehouseDetail).managerAssignments ?? [])
      .map((a) => a.manager)
      .filter((m): m is WarehouseManagerRef => Boolean(m));
  }
  if (Array.isArray(w.managerAssignments)) {
    return (w.managerAssignments ?? [])
      .map((a) => (a as WarehouseManagerAssignment).manager)
      .filter((m): m is WarehouseManagerRef => Boolean(m));
  }
  return [];
};

export const warehouseLinkedCommodities = (
  w: AdminWarehouseDetail
): WarehouseCommodityRef[] => {
  if (Array.isArray(w.commodities) && w.commodities.length > 0) {
    return w.commodities;
  }
  if (Array.isArray(w.warehouseCommodities)) {
    return w.warehouseCommodities
      .map((c) => c.commodity)
      .filter((c): c is WarehouseCommodityRef => Boolean(c));
  }
  return [];
};
