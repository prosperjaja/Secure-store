/**
 * Tenant-admin warehouse manager types.
 * Mirrors /store/v1/admin/managers* endpoints.
 *
 * Note on shape asymmetry: the WRITE payloads (POST/PATCH) nest personal info
 * under `personalInfo` and account config under `accountSetup`. The READ
 * responses, however, flatten everything to the root — so `firstName`,
 * `email`, `status`, `managerAssignments` etc. live directly on the manager
 * object. We model both shapes here.
 */

import type { SentLink, SentPasswordLink } from "./auth";

export type ManagerStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | "DEACTIVATED";

export type ManagerGender = "MALE" | "FEMALE" | "OTHER";

export interface ManagerPermissions {
  manageClients: boolean;
  manageReceipts: boolean;
  viewReports: boolean;
  approveDeposit: boolean;
}

export interface ManagerNotificationPrefs {
  email: boolean;
  sms: boolean;
  inApp: boolean;
}

/** Write-only nested shape — used in CreateManagerPayload / UpdateManagerPayload. */
export interface ManagerPersonalInfoInput {
  firstName: string;
  middleName?: string | null;
  lastName: string;
  gender?: ManagerGender | null;
  dateOfBirth?: string | null;
  residentialAddress?: string | null;
  phoneNumber?: string | null;
  contactEmail?: string | null;
  employmentDate?: string | null;
  profilePhotoUrl?: string | null;
}

export interface ManagerAccountSetup {
  permissions?: ManagerPermissions;
  notificationPrefs?: ManagerNotificationPrefs;
}

export interface ManagerWarehouseRef {
  id: string;
  name: string;
  code?: string | null;
  location?: string | null;
  state?: string | null;
  address?: string | null;
  capacityMt?: number | null;
  status?: string | null;
  /** Populated when this warehouse comes from a manager assignment record. */
  assignedAt?: string | null;
  _count?: { receipts?: number; [key: string]: unknown };
}

/** Row from the manager_warehouse join table — the read endpoints attach these. */
export interface ManagerWarehouseAssignment {
  id?: string;
  managerId?: string;
  warehouseId?: string;
  warehouse?: ManagerWarehouseRef;
  assignedAt?: string;
  unassignedAt?: string | null;
  [key: string]: unknown;
}

/**
 * Flat read shape — what /admin/managers and /admin/managers/{id} actually
 * return. Most fields are optional/nullable because the backend may not have
 * captured them yet (e.g. `managerCode: null` for freshly-created managers).
 */
export interface Manager {
  id: string;
  status: ManagerStatus;
  // Personal
  firstName: string;
  middleName?: string | null;
  lastName: string;
  email?: string | null; // auto-generated login email
  contactEmail?: string | null;
  phoneNumber?: string | null;
  gender?: ManagerGender | null;
  dateOfBirth?: string | null;
  residentialAddress?: string | null;
  employmentDate?: string | null;
  profilePhotoUrl?: string | null;
  // Identity / counts
  managerCode?: string | null;
  /**
   * Live counts scoped to the warehouses this manager currently oversees.
   * Added by the BE owner to feed the portfolio KPI cards without the
   * client recomputing from `clients`/`assignments`. Both fields are
   * derived live (no cache), so they stay coherent with the WM dashboard
   * and warehouse-detail counts.
   */
  stats?: {
    totalClients?: number;
    activeClients?: number;
    assignedWarehouses?: number;
  };
  /** Legacy root-level counts — retained for tolerance with older projections. */
  totalClients?: number;
  activeClients?: number;
  capacityUtilizedMt?: number;
  capacityTotalMt?: number;
  lastActivityAt?: string | null;
  // Relationships
  accountSetup?: ManagerAccountSetup;
  permissions?: ManagerPermissions;
  notificationPrefs?: ManagerNotificationPrefs;
  managerAssignments?: ManagerWarehouseAssignment[];
  warehouses?: ManagerWarehouseRef[];
  // Timestamps
  createdAt?: string;
  updatedAt?: string;
}

export interface ManagerListStats {
  total?: number;
  active?: number;
  inactive?: number;
  suspended?: number;
  deactivated?: number;
  newlyRegistered?: number;
  [key: string]: unknown;
}

export interface ManagerListMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

export interface ManagerListResponse {
  data: Manager[];
  meta?: ManagerListMeta;
  stats?: ManagerListStats;
}

export interface ManagerListParams {
  status?: ManagerStatus;
  search?: string;
  page?: string | number;
  limit?: string | number;
}

export interface CreateManagerPayload {
  personalInfo: ManagerPersonalInfoInput;
  accountSetup?: ManagerAccountSetup;
  warehouseIds?: string[];
}

/** No `warehouseIds`: the backend doesn't take them on edit (P2-43).
 *  Warehouses change through assign-warehouses and unassign. A `""` photo
 *  URL clears the photo. */
export type UpdateManagerPayload = {
  personalInfo?: Partial<ManagerPersonalInfoInput>;
  accountSetup?: Partial<ManagerAccountSetup>;
};

/**
 * Sign-in details from the create and reset-password endpoints: the login
 * email and where to sign in. No password: the manager sets their own from
 * an emailed link (SEC-09). Fields are loose because backend may format
 * them differently — we render whichever is present.
 */
export interface ManagerCredentials {
  /** Not part of the BE `credentials` block: copied in from `manager`. */
  managerId?: string;
  loginEmail?: string;
  email?: string;
  /** Not part of the BE `credentials` block: copied in from `manager`. */
  managerCode?: string;
  /** `${FRONTEND_URL}/sign-in`. */
  loginUrl?: string;
  /**
   * Not part of the BE `credentials` block either: where the link to set a
   * password went, from `invite` (create; null when the email couldn't be
   * sent) or `passwordLink` (reset).
   */
  invite?: SentLink | SentPasswordLink | null;
  [key: string]: unknown;
}

export interface CreateManagerResponse {
  manager?: Manager;
  credentials?: ManagerCredentials;
  /** Where the link to set a password went; null when the email couldn't
   *  be sent (send another with POST /admin/managers/:id/reset-password). */
  invite?: SentLink | null;
  /** Some backends may flatten credentials onto the response. */
  loginEmail?: string;
  email?: string;
  managerCode?: string;
  [key: string]: unknown;
}

/** POST /admin/managers/:id/reset-password: a link, not a password. The
 *  password doesn't change until the manager sets one from the link. */
export interface ResetPasswordResponse {
  credentials?: ManagerCredentials;
  passwordLink: SentPasswordLink;
}

export interface AssignWarehousesPayload {
  warehouseIds: string[];
}

export interface ManagerClient {
  id: string;
  clientId?: string;
  /** Human-readable client code, e.g. CLT-2026-0001. */
  clientCode?: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  email?: string | null;
  type?: string;
  /**
   * Canonical receipt count — scoped to the calling manager's warehouses
   * by the BE projection. The legacy `receiptsCount` / `totalReceipts`
   * names are kept below for tolerance with older deploys.
   */
  receiptCount?: number;
  receiptsCount?: number;
  totalReceipts?: number;
  receipts?: number;
  /**
   * Canonical total quantity in metric tons (same scope as receiptCount).
   * Legacy aliases retained so the cell populates regardless of shape.
   */
  totalQuantityMt?: number;
  totalWeightMt?: number;
  weightMt?: number;
  totalWeight?: number;
  weight?: number;
  /** Canonical timestamp; alternatives kept for tolerance. */
  lastDepositAt?: string | null;
  lastDeposit?: string | null;
  /**
   * Canonical fee total. BE owner ships `null` for now (column not yet
   * computed) — the cell shows "—" via the formatter.
   */
  outstandingFee?: number | null;
  fees?: number | null;
  outstanding?: number | null;
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED" | string;
  [key: string]: unknown;
}

export interface ManagerClientsParams {
  status?: string;
  page?: string | number;
  limit?: string | number;
}

export interface ManagerClientsResponse {
  data: ManagerClient[];
  meta?: ManagerListMeta;
}

export const MANAGER_STATUS_LABELS: Record<ManagerStatus, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  SUSPENDED: "Suspended",
  DEACTIVATED: "Deactivated",
};

export const PERMISSION_LABELS: Record<keyof ManagerPermissions, string> = {
  manageClients: "Manage Clients",
  manageReceipts: "Manage Receipts",
  viewReports: "View Reports",
  approveDeposit: "Approve Deposit",
};

/* ───────────────────────── Helpers ───────────────────────── */

export const managerFullName = (m: Manager): string =>
  [m.firstName, m.middleName, m.lastName]
    .filter((s): s is string => Boolean(s && s.trim()))
    .join(" ")
    .trim();

/**
 * Resolve assigned warehouses from whichever field the backend populated.
 * Falls back to an empty array.
 */
export const managerAssignedWarehouses = (m: Manager): ManagerWarehouseRef[] => {
  if (Array.isArray(m.warehouses) && m.warehouses.length > 0) return m.warehouses;
  if (Array.isArray(m.managerAssignments) && m.managerAssignments.length > 0) {
    return m.managerAssignments
      .map((a) => a.warehouse)
      .filter((w): w is ManagerWarehouseRef => Boolean(w));
  }
  return [];
};
