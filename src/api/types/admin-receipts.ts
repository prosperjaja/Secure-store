/**
 * Tenant-admin receipts (warehouse receipts) types.
 * Mirrors /store/v1/admin/receipts* endpoints.
 */

export type AdminReceiptStatus =
  | "ACTIVE"
  | "PLEDGED"
  | "LIEN"
  | "WITHDRAWN"
  | "PARTIALLY_WITHDRAWN"
  | "TRADED"
  | "CANCELLED"
  | "EXPIRED";

export type AdminReceiptApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface AdminReceiptClientRef {
  id?: string;
  clientId?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  email?: string;
  phoneNumber?: string;
}

export interface AdminReceiptCommodityRef {
  id?: string;
  name?: string;
  code?: string;
  unitOfMeasure?: string;
}

export interface AdminReceiptWarehouseRef {
  id?: string;
  name?: string;
  code?: string;
  location?: string;
  section?: string;
}

export interface AdminReceiptManagerRef {
  id?: string;
  /** Pre-joined display name from the backend (preferred). */
  name?: string;
  managerCode?: string;
  /** Legacy fallback components — kept for tolerance. */
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  /**
   * Real `/files/<key>` URL from POST /storage/upload. Surfaced on every
   * manager reference (filer, approver) by the BE projection so the FE
   * can render avatars alongside "Filed by" / "Approved by" lines.
   */
  profilePhotoUrl?: string | null;
}

/**
 * Storage fee policy attached to the receipt. Resolved by the backend's
 * `resolvePolicy` fallback chain (warehouse+commodity → warehouse →
 * commodity → tenant default); `scope` tells the UI which rung matched.
 */
/**
 * Matches the backend's `FeeType` enum verbatim (PER_MT_PER_MONTH,
 * PER_MT_PER_DAY, PER_BAG_PER_WEEK, FLAT_RATE). `string` kept as an escape
 * hatch in case the enum extends — we still render via the labels map.
 */
export type StorageFeeType =
  | "PER_MT_PER_MONTH"
  | "PER_MT_PER_DAY"
  | "PER_BAG_PER_WEEK"
  | "FLAT_RATE"
  | string;

export type StorageFeeBillingFrequency =
  | "MONTHLY"
  | "WEEKLY"
  | "DAILY"
  | string;

export type StorageFeePolicyScope =
  | "warehouse+commodity"
  | "warehouse"
  | "commodity"
  | "tenant-default"
  | string;

export interface AdminReceiptStorageFeePolicy {
  id?: string;
  feeType?: StorageFeeType;
  rate?: number;
  billingFrequency?: StorageFeeBillingFrequency;
  gracePeriodDays?: number;
  latePenaltyPct?: number;
  currency?: string;
  scope?: StorageFeePolicyScope;
  [key: string]: unknown;
}

/**
 * In-flight request holding an admin receipt — populated by the backend on
 * any HELD_* row so the TA modal can branch the Approve button between
 * `/admin/receipts/:id/approve` (fresh deposits) and the request-specific
 * endpoint (`/withdrawals/:id/approve`, `/loans/:id/approve`).
 *
 * `paymentConfirmed` is derived backend-side from the withdrawal status
 * (true iff status ∈ {PAID_PENDING_APPROVAL, APPROVED}). LOAN/TRADE rows
 * leave it undefined.
 */
export interface AdminReceiptActiveRequest {
  kind: "WITHDRAWAL" | "LOAN" | "TRADE" | string;
  id: string;
  reference?: string | null;
  status?: string | null;
  quantity?: number | string | null;
  amount?: number | null;
  currency?: string | null;
  requestedAt?: string | null;
  paymentConfirmed?: boolean;
}

export interface AdminReceipt {
  id: string;
  receiptNumber?: string;
  status?: AdminReceiptStatus | string;
  approvalStatus?: AdminReceiptApprovalStatus | string;
  // Client
  clientId?: string;
  client?: AdminReceiptClientRef;
  // Commodity
  commodityId?: string;
  commodity?: AdminReceiptCommodityRef;
  commodityType?: string;
  // Warehouse + manager
  warehouseId?: string;
  warehouse?: AdminReceiptWarehouseRef;
  managerId?: string;
  manager?: AdminReceiptManagerRef;
  /** Resolved fee policy for storage on this receipt (warehouse + commodity-aware). */
  storageFeePolicy?: AdminReceiptStorageFeePolicy;
  /** Populated ONLY for HELD_* rows. Drives the TA approve-button branching
   *  between /admin/receipts/:id/approve and /withdrawals|loans/:id/approve. */
  request?: AdminReceiptActiveRequest | null;
  /**
   * For the signed-in admin: approving this would be refused with
   * SELF_APPROVAL_NOT_ALLOWED, because they recorded the deposit or
   * confirmed the payment of the withdrawal holding it. Per caller: two
   * admins see different values. The approve routes still check.
   */
  selfApprovalBlocked?: boolean;
  // Storage + measurement
  warehouseSection?: string;
  /** Backend ships this as a string ("300", "100" …). Legacy fixtures and
   *  some derived contexts use a plain number — accept both at the type
   *  level so consumers don't have to widen on every read. */
  quantity?: number | string;
  quantityUnit?: string;
  weightMt?: number;
  grade?: string;
  qualityGrade?: string;
  /** Receipt grouping the backend tags each row with for the
   *  Active / Liened / Cancelled tabs in client-facing receipt management. */
  group?: "ACTIVE" | "LIENED" | "CANCELLED" | string;
  // Dates / fees
  depositDate?: string;
  dateIssued?: string;
  storageFee?: number;
  currency?: string;
  // Approval metadata
  approvalNotes?: string | null;
  rejectionReason?: string | null;
  approvedAt?: string | null;
  rejectedAt?: string | null;
  approvedBy?: string | null;
  rejectedBy?: string | null;
  // Timestamps
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export interface AdminReceiptListMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

export interface AdminReceiptListStats {
  total?: number;
  active?: number;
  approved?: number;
  rejected?: number;
  pending?: number;
  [key: string]: unknown;
}

/**
 * GET /admin/receipts/stats — dedicated counts endpoint that drives the
 * four TA-receipt-management header cards. SPLIT internal nodes are
 * excluded from every count.
 *
 * `pendingOrRejected` is server-side `pendingReceipts + rejectedReceipts`,
 * shipped as a single field so the "Pending / Rejected" card doesn't have
 * to add them up client-side.
 */
export interface AdminReceiptStatsResponse {
  totalReceipts: number;
  activeReceipts: number;
  approvedReceipts: number;
  pendingReceipts: number;
  rejectedReceipts: number;
  pendingOrRejected: number;
}

export interface AdminReceiptListResponse {
  data: AdminReceipt[];
  meta?: AdminReceiptListMeta;
  stats?: AdminReceiptListStats;
}

export interface AdminReceiptListParams {
  status?: AdminReceiptStatus | string;
  approvalStatus?: AdminReceiptApprovalStatus;
  warehouseId?: string;
  clientId?: string;
  page?: string | number;
  limit?: string | number;
}

/** `GET /admin/receipts/pending-approvals`, oldest first (B-19). */
export interface PendingApprovalsParams {
  page?: number;
  limit?: number;
}

export interface ApproveReceiptPayload {
  notes?: string;
}

export interface RejectReceiptPayload {
  rejectionReason: string;
}

export const ADMIN_RECEIPT_STATUS_LABELS: Record<AdminReceiptStatus, string> = {
  ACTIVE: "Active",
  PLEDGED: "Pledged",
  LIEN: "Lien",
  WITHDRAWN: "Withdrawn",
  PARTIALLY_WITHDRAWN: "Partially Withdrawn",
  TRADED: "Traded",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
};

export const ADMIN_APPROVAL_STATUS_LABELS: Record<
  AdminReceiptApprovalStatus,
  string
> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

/* ──────────── Helpers ──────────── */

export const receiptClientName = (r: AdminReceipt): string =>
  r.client?.name ||
  [r.client?.firstName, r.client?.lastName]
    .filter((s): s is string => Boolean(s && s.trim()))
    .join(" ")
    .trim() ||
  "—";

export const receiptManagerName = (r: AdminReceipt): string => {
  const joined = r.manager?.name?.trim();
  if (joined) return joined;
  const fallback = [r.manager?.firstName, r.manager?.lastName]
    .filter((s): s is string => Boolean(s && s.trim()))
    .join(" ")
    .trim();
  return fallback || "—";
};

/**
 * Short suffix used in inline rate rendering — e.g. "₦250 per MT / month".
 * For the full sentence form ("Per metric ton, per month"), use the
 * `STORAGE_FEE_TYPE_LABELS` exported from `src/api/types/storage-fees.ts`.
 */
export const STORAGE_FEE_TYPE_LABELS: Record<string, string> = {
  PER_MT_PER_MONTH: "per MT / month",
  PER_MT_PER_DAY: "per MT / day",
  PER_BAG_PER_WEEK: "per bag / week",
  FLAT_RATE: "flat (one-off)",
};

export const STORAGE_FEE_SCOPE_LABELS: Record<string, string> = {
  "warehouse+commodity": "Warehouse + commodity",
  warehouse: "Warehouse-wide",
  commodity: "Commodity-wide",
  "tenant-default": "Tenant default",
};

export const receiptCommodityName = (r: AdminReceipt): string =>
  r.commodity?.name || r.commodityType || "—";

export const receiptWarehouseName = (r: AdminReceipt): string =>
  r.warehouse?.name || "—";
