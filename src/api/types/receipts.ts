import { ReceiptType } from "./common";

/**
 * Active withdrawal / loan / trade request holding a receipt. Backend
 * populates this **only for HELD_*** rows (LIENED group); on ACTIVE rows
 * the field is `null`. Gives the UI everything it needs to render a second
 * chip — e.g. "HELD_WITHDRAWAL · withdrawal W-xxx · paid pending approval".
 */
export interface ReceiptActiveRequest {
  /** Kind of action holding the receipt. */
  kind: "WITHDRAWAL" | "LOAN" | "TRADE" | string;
  id: string;
  /** Human-readable reference (e.g. "W-1778…"). */
  reference?: string | null;
  /** Workflow state of the request itself
   *  (PENDING_APPROVAL, PAID_PENDING_APPROVAL, APPROVED, etc.). */
  status?: string | null;
  quantity?: number | string | null;
  amount?: number | null;
  currency?: string | null;
  requestedAt?: string | null;
}

export interface ReceiptListItem {
  id: string;
  receiptNumber: string;
  commodityName?: string;
  commodity?: string;
  /** Unit shipped on `/receipts` rows (e.g. "METRIC_TON"). */
  commodityUnit?: string;
  quantity: number;
  /** ACTIVE-only running balance; 0 for everything else. */
  quantityAvailable?: number;
  status: string;
  /** Approval state of the receipt itself (PENDING / APPROVED / REJECTED). */
  approvalStatus?: string;
  /** Logical grouping the backend tags each row with for the
   *  Active / Liened / Cancelled tabs in client-facing tables. */
  group?: "ACTIVE" | "LIENED" | "CANCELLED" | string;
  unit?: string;
  /** Pre-joined warehouse display name on list rows. The comprehensive
   *  detail endpoint widens this to a `{ name, location, code }` object —
   *  see `ReceiptDetail` for the override. */
  warehouse?: string;
  /** Pre-joined display name on newer responses. */
  warehouseName?: string;
  /** Warehouse UUID — present alongside the human-readable `warehouse` name on
   *  newer responses; useful for deep-linking from notifications. */
  warehouseId?: string;
  /** Canonical deposit date on `/commodities/:id/receipts` and `/receipts`. */
  depositDate?: string;
  /** Legacy alias still emitted by some endpoints — kept for tolerance. */
  dateOfDeposit?: string;
  expiryDate?: string;
  /** ISO timestamp the receipt row was created. */
  createdAt?: string;
  grade?: string;
  /** Populated ONLY for HELD_* rows. Null on ACTIVE rows. */
  request?: ReceiptActiveRequest | null;
}

/**
 * A receipt node as it appears in lineage links on the detail endpoint.
 * Loose because backend ships a subset and may extend it: `descendants`
 * carry `{ id, receiptNumber, status, quantity }` with `quantity` as a
 * Decimal string, and `provenance.pathToRoot` carries no quantity at all.
 * Neither sends a unit or an available figure.
 */
export interface ReceiptLineageNode {
  id?: string;
  receiptNumber?: string | null;
  status?: string | null;
  quantity?: number | string | null;
  commodityName?: string | null;
  commodity?: string | null;
  warehouseName?: string | null;
  unit?: string | null;
  grade?: string | number | null;
  dateOfDeposit?: string | null;
  [key: string]: unknown;
}

/* ── Comprehensive detail shape — backend delegates to
 *    InventoryQueryService.getReceiptDetail so the client sees everything
 *    the admin/manager equivalent sees (manager, storage policy, provenance,
 *    descendants, timeline, active request). ── */

export interface ReceiptManagerRef {
  id?: string;
  name?: string;
  managerCode?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  /**
   * Real `/files/<key>` URL from POST /storage/upload. Set on the
   * underlying User row; the BE projection now surfaces it on every
   * manager/approvedBy reference so the FE can render the same avatar
   * pattern next to "Filed by" / "Approved by" lines.
   */
  profilePhotoUrl?: string | null;
}

export interface ReceiptOwnerRef {
  id?: string;
  firstName?: string | null;
  lastName?: string | null;
}

export interface ReceiptWarehouseRef {
  id?: string;
  name?: string;
  location?: string | null;
  code?: string | null;
}

export interface ReceiptStorageFeePolicy {
  id?: string;
  feeType?: string;
  rate?: number;
  billingFrequency?: string;
  gracePeriodDays?: number;
  latePenaltyPct?: number;
  currency?: string;
  /** Which rung of the fallback chain matched (warehouse+commodity → warehouse → commodity → tenant-default). */
  scope?: string;
}

export interface ReceiptProvenance {
  rootReceiptId?: string | null;
  parentReceiptId?: string | null;
  pathToRoot?: ReceiptLineageNode[];
}

export interface ReceiptTimelineEntry {
  id?: string;
  eventType?: string | null;
  txnType?: string | null;
  txnId?: string | null;
  status?: string | null;
  quantity?: number | string | null;
  occurredAt?: string | null;
  actor?: string | null;
  actorRole?: string | null;
  description?: string | null;
  metadata?: Record<string, unknown> | null;
}

/**
 * Shape of GET /receipts/:id for clients. The backend now delegates to
 * `InventoryQueryService.getReceiptDetail` and ships everything the
 * admin/manager equivalent endpoints see — same fields, client-scoped
 * authorisation check kept at the front.
 *
 * The detail payload widens `warehouse` to a `{ name, location, code }`
 * object, may ship `null` for `warehouseName`, sends `quantity` as a
 * Decimal string and sends no `quantityAvailable` at all — `Omit` strips
 * the list-row declarations so this works without forcing every list
 * consumer to widen. What's available or withdrawn has to be worked out
 * from `status` and `descendants`.
 *
 * Legacy `parentReceipt` / `childReceipts` kept for tolerance with the
 * pre-migration response shape.
 */
export interface ReceiptDetail
  extends Omit<
    ReceiptListItem,
    "warehouse" | "warehouseName" | "quantity" | "quantityAvailable"
  > {
  warehouseName?: string | null;
  /** Prisma Decimal as a string ("12.5"), not a number like list rows. */
  quantity: string;

  /** WM who filed the original deposit (from the genesis ledger event). */
  manager?: ReceiptManagerRef | null;
  /** Resolved storage fee policy via the standard fallback chain. */
  storageFeePolicy?: ReceiptStorageFeePolicy | null;

  owner?: ReceiptOwnerRef | null;
  /** Detail endpoint ships the warehouse as an object; list rows ship a string. */
  warehouse?: string | ReceiptWarehouseRef | null;

  /**
   * Quality intake fields — `grade` is the human-confirmed value (also on
   * ReceiptListItem); `computedGrade` is what the scorer produced from
   * intake measurements. They're usually identical; surfacing both lets the
   * UI render "Grade 2 (computed: Grade 2)" when they diverge for
   * dispute-trail purposes.
   */
  computedGrade?: string | number | null;

  /**
   * Admin approval audit. `approvedAt` is when the warehouse formally
   * signed off (≠ dateOfDeposit, which is when the goods arrived);
   * `approvedBy` is the admin who admitted the receipt — what a printed
   * receipt would historically carry as the signature line.
   */
  approvedAt?: string | null;
  approvedBy?: ReceiptManagerRef | null;

  /** rootReceiptId + parentReceiptId + full pathToRoot for the lineage. */
  provenance?: ReceiptProvenance | null;
  /** Child receipts produced by splits (partial withdrawal/pledge/trade).
   *  Direct children only; grandchildren aren't sent. */
  descendants?: ReceiptLineageNode[];
  /** Every InventoryEvent against this receipt, oldest first. */
  timeline?: ReceiptTimelineEntry[];

  /** Legacy fields kept so older responses still render. */
  parentReceipt?: ReceiptLineageNode | null;
  childReceipts?: ReceiptLineageNode[];

  [key: string]: unknown;
}

export interface ReceiptListParams {
  status?: string;
  page?: number | string;
  limit?: number | string;
  /** Every word must match the receipt number, the commodity, or the
   *  warehouse's name or code. */
  search?: string;
  /** Only receipts a pledge can be made from now: active and approved
   *  (R-74). */
  pledgeable?: boolean;
}

export interface ReceiptPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/**
 * Backend currently returns `{ data, meta }` for paginated receipts but has
 * historically also returned a flat array or `{ items, pagination }`. We
 * accept all three shapes and normalise at the hook layer.
 */
export type ReceiptListResponse =
  | ReceiptListItem[]
  | { data: ReceiptListItem[]; meta?: ReceiptPagination }
  | { items: ReceiptListItem[]; pagination?: ReceiptPagination };

export interface NormalisedReceiptList {
  items: ReceiptListItem[];
  pagination?: ReceiptPagination;
}

// Alias kept so the richer dashboard/receipts/commodities/withdrawals
// modules can keep referring to "WarehouseReceipt" until the backend
// lands the richer response shape described in the spec.
export type WarehouseReceipt = ReceiptListItem;

/**
 * GET /receipts/stats — drives the four-tab badges plus a few legacy fields
 * still read by older surfaces during the rollout.
 *
 * Invariant the backend enforces (SPLIT excluded everywhere):
 *   byGroup.active + byGroup.liened + byGroup.cancelled === total
 */
export interface ReceiptStatsByGroup {
  active: number;
  liened: number;
  cancelled: number;
}

export interface ReceiptStats {
  /** Sum across all three groups — drives the "All" tab badge. */
  total?: number;
  byGroup?: ReceiptStatsByGroup;
  /** Legacy aliases kept until every consumer reads `byGroup` — safe to remove later. */
  totalIssued?: number;
  totalActive?: number;
  totalPledged?: number;
  totalWithdrawn?: number;
}

export interface TransactionReceipt {
  id: string;
  receiptNumber: string;
  type: ReceiptType;
  transactionId: string;
  warehouseReceiptId?: string;
  warehouseId?: string;
  commodityId?: string;
  quantity?: number;
  unit?: string;
  amount: number;
  feeBreakdown?: { label: string; amount: number }[];
  status: "ISSUED" | "VOIDED";
  issuedAt: string;
  pdfUrl?: string;
}
