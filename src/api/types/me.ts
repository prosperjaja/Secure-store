/**
 * Client-self ("/me/*") read endpoints. These mirror the manager-facing
 * shapes but are scoped to the logged-in client by the backend, with no
 * tenant-wide leakage.
 */

import { WmTotalVolume } from "./wm";

/* ─────────────────── Inventory lookup (cascading) ─────────────────── */

/** Row returned by GET /me/inventory/warehouses. */
export interface MeInventoryWarehouse {
  id: string;
  name: string;
  code?: string | null;
  location?: string | null;
  /** Number of receipts in this warehouse currently eligible for withdrawal. */
  eligibleReceiptCount?: number;
  [key: string]: unknown;
}

/** Row returned by GET /me/inventory/warehouses/:warehouseId/commodities. */
export interface MeInventoryCommodity {
  id: string;
  name: string;
  code?: string | null;
  unit?: string | null;
  /** Available quantity in this warehouse for this commodity (sum of eligible receipts). */
  eligibleQuantity?: number;
  eligibleReceiptCount?: number;
  [key: string]: unknown;
}

/* ───────────────────────── Dashboard ───────────────────────── */

export interface MeDashboardCard {
  value?: number;
  deltaLast2Months?: number;
}

export interface MeDashboardValueCard {
  value: number;
  currency: string;
}

/** GET /me/dashboard — sophisticated cards + system status. */
export interface MeDashboard {
  cards?: {
    totalReceipts?: MeDashboardCard;
    /** Count of ACTIVE+APPROVED receipt leaves. */
    activeReceipts?: MeDashboardCard;
    /** Per-unit + per-commodity breakdown, like WM/TA dashboards. */
    totalCommodity?: WmTotalVolume;
    /** All HELD_* (loan + trade liens). */
    underLien?: MeDashboardCard;
    /** Strictly HELD_LOAN. */
    totalPledged?: MeDashboardCard;
    pendingWithdrawal?: MeDashboardCard;
    /** Placeholder until a price source per commodity lands. */
    totalValueNgn?: MeDashboardValueCard;
  };
  /** Small "System Status" panel beneath the cards. */
  systemStatus?: {
    totalDeposits?: number;
    totalWithdrawals?: number;
  };
  [key: string]: unknown;
}

/* ─────────────────── Activity trend (sophisticated) ───────────────────
 * GET /me/activity-trend?range=7d|1m|3m|1y
 * Backend chooses day-buckets for short ranges, month-buckets for ≥3m.
 */

export type MeActivityTrendRange = "7d" | "1m" | "3m" | "1y";
export type MeActivityTrendGranularity = "day" | "month" | string;

export interface MeActivityTrendBucket {
  /** ISO date string for the bucket start. */
  bucket: string;
  deposits?: number;
  withdrawals?: number;
  loans?: number;
  trades?: number;
}

export interface MeActivityTrendResponse {
  range: MeActivityTrendRange;
  granularity: MeActivityTrendGranularity;
  total: number;
  series: MeActivityTrendBucket[];
}

/* ─────────────────── Transactions (client-scoped) ───────────────────
 * GET /me/transactions/stats             → cards
 * GET /me/transactions?type=…&search=…   → table
 * GET /me/transactions/:type/:id         → row → detail
 *
 * Backend auto-scopes via the authenticated user — clientId = caller, plus
 * OR: [sellerId, buyerId] for TRADE rows. Pricing for TRADE is exchange-
 * driven, so amount is not on the row shape.
 */

export type MeTransactionType =
  | "DEPOSIT"
  | "WITHDRAWAL"
  /** Legacy loans; pledges to banks are PLEDGE. */
  | "LOAN"
  | "PLEDGE"
  /** A release request to a bank (batch 2C). */
  | "RELEASE"
  | "TRADE";

/** Cards above the table. `dispatches` counts completed withdrawal
 *  dispatches; `pledges` counts pledges to banks, `loans` legacy loans. */
export interface MeTransactionStats {
  totalTransactions: number;
  withdrawals: number;
  deposits: number;
  pledges: number;
  loans?: number;
  dispatches: number;
}

export interface MeTransactionRow {
  id: string;
  type: MeTransactionType | string;
  reference?: string | null;
  status?: string | null;
  commodity?: string | null;
  /** Unit of measurement for the commodity on this row (e.g. METRIC_TON). */
  unit?: string | null;
  quantity?: number | string | null;
  receiptId?: string | null;
  receiptNumber?: string | null;
  commodityId?: string | null;
  warehouseId?: string | null;
  warehouseName?: string | null;
  /** On TRADE rows the backend sends "SELL" or "BUY" so the UI can show the
   *  user's side of the trade; on PLEDGE and RELEASE rows, the bank's name. */
  counterparty?: string | null;
  date?: string | null;
  [key: string]: unknown;
}

export interface MeTransactionListMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

export interface MeTransactionListResponse {
  data: MeTransactionRow[];
  meta?: MeTransactionListMeta;
}

/** GET /me/transactions/export — the same filters as the list. */
export interface MeTransactionExportParams {
  type?: MeTransactionType;
  from?: string;
  to?: string;
  search?: string;
}

export interface MeTransactionListParams {
  type?: MeTransactionType;
  from?: string;
  to?: string;
  search?: string;
  page?: number | string;
  limit?: number | string;
}

/** A receipt node returned in `pathToRoot` / `descendants`. */
export interface MeLineageNode {
  id?: string;
  receiptNumber?: string | null;
  status?: string | null;
  quantity?: number | string | null;
  commodity?: string | null;
  commodityName?: string | null;
  unit?: string | null;
  grade?: string | number | null;
  parentReceiptId?: string | null;
  rootReceiptId?: string | null;
  createdAt?: string | null;
  [key: string]: unknown;
}

/** A ledger / timeline event. */
export interface MeLedgerEntry {
  id?: string;
  eventType?: string | null;
  txnType?: string | null;
  txnId?: string | null;
  action?: string | null;
  status?: string | null;
  description?: string | null;
  message?: string | null;
  actor?: string | null;
  actorRole?: string | null;
  quantity?: number | string | null;
  occurredAt?: string | null;
  createdAt?: string | null;
  timestamp?: string | null;
  metadata?: Record<string, unknown> | null;
  [key: string]: unknown;
}

/* ── Nested shapes inside `record.receipt` ── */

export interface MeReceiptCommodity {
  id?: string;
  name?: string;
  code?: string | null;
  description?: string | null;
  unitOfMeasure?: string | null;
  gradingLogic?: string | null;
  numberOfGrades?: number | null;
  standardBagWeightKg?: number | null;
  [key: string]: unknown;
}

export interface MeReceiptWarehouseRef {
  id?: string;
  name?: string;
  location?: string | null;
  code?: string | null;
  state?: string | null;
  address?: string | null;
  type?: string | null;
  status?: string | null;
  [key: string]: unknown;
}

export interface MeTransactionRecordReceipt {
  id?: string;
  receiptNumber?: string;
  status?: string | null;
  approvalStatus?: string | null;
  quantity?: number | string | null;
  grade?: string | number | null;
  commodityId?: string | null;
  warehouseId?: string | null;
  clientId?: string | null;
  parentReceiptId?: string | null;
  rootReceiptId?: string | null;
  isParent?: boolean;
  supersededAt?: string | null;
  dateOfDeposit?: string | null;
  expiryDate?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  commodity?: MeReceiptCommodity | null;
  warehouse?: MeReceiptWarehouseRef | null;
  [key: string]: unknown;
}

/**
 * The raw transaction row at `responseData.record`. Shape varies per type;
 * we keep optional financial fields (storageFee / handlingFee / totalFee /
 * currency) because they appear on WITHDRAWAL and may extend to other
 * types over time.
 */
export interface MeTransactionRecord {
  id?: string;
  reference?: string | null;
  status?: string | null;
  quantity?: number | string | null;
  reason?: string | null;
  plannedDate?: string | null;
  storageFee?: number | null;
  handlingFee?: number | null;
  totalFee?: number | null;
  currency?: string | null;
  approvedById?: string | null;
  approvedAt?: string | null;
  rejectionReason?: string | null;
  feesBilledAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  receipt?: MeTransactionRecordReceipt | null;
  /** TRADE: the two sides, and the price the seller set. */
  sellerId?: string | null;
  buyerId?: string | null;
  pricePerUnit?: number | null;
  totalPrice?: number | null;
  /** PLEDGE: the pledge's unit and expiry. */
  unit?: string | null;
  expiresAt?: string | null;
  /** PLEDGE and RELEASE: the bank. */
  financierOrg?: { id?: string; name?: string; logoUrl?: string | null } | null;
  /** RELEASE: one line per lien in the request. */
  lines?: MeReleaseLine[] | null;
  [key: string]: unknown;
}

export interface MeReleaseLine {
  id?: string;
  quantity?: number | string | null;
  receipt?: MeTransactionRecordReceipt | null;
  lien?: {
    id?: string;
    status?: string | null;
    remainingQuantity?: number | string | null;
  } | null;
  [key: string]: unknown;
}

/* ── `receiptLineage` rich object ── */

export interface MeReceiptOwnerRef {
  id?: string;
  firstName?: string;
  lastName?: string;
  [key: string]: unknown;
}

export interface MeReceiptProvenance {
  rootReceiptId?: string | null;
  parentReceiptId?: string | null;
  pathToRoot?: MeLineageNode[];
}

export interface MeReceiptOrigin {
  sourceTxnType?: string | null;
  sourceTxnId?: string | null;
  sourceEvent?: { id?: string | null; eventType?: string | null } | null;
}

export interface MeReceiptLineage {
  id?: string;
  receiptNumber?: string | null;
  status?: string | null;
  approvalStatus?: string | null;
  group?: string | null;
  isParent?: boolean;
  supersededAt?: string | null;
  quantity?: number | string | null;
  commodity?: string | null;
  unit?: string | null;
  warehouse?: { name?: string | null; location?: string | null } | null;
  owner?: MeReceiptOwnerRef | null;
  provenance?: MeReceiptProvenance | null;
  origin?: MeReceiptOrigin | null;
  descendants?: MeLineageNode[];
  timeline?: MeLedgerEntry[];
  [key: string]: unknown;
}

/**
 * Row-level transaction detail. `record` is the raw transaction (with the
 * nested receipt + relations), `receiptLineage` is a single rich object
 * with provenance / descendants / receipt-level timeline, and
 * `ledgerTrail` is an optional transaction-level event log (may be null).
 */
export interface MeTransactionDetail {
  type: MeTransactionType | string;
  record?: MeTransactionRecord | null;
  receiptLineage?: MeReceiptLineage | null;
  ledgerTrail?: MeLedgerEntry[] | null;
  [key: string]: unknown;
}
