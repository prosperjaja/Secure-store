/**
 * Warehouse-manager portal types.
 * Mirrors the manager-facing /store/v1/manager/* endpoints — the WM's own
 * clients, assigned warehouses, commodity grading parameters and deposits.
 *
 * NOTE: this is distinct from src/api/types/managers.ts, which models the
 * tenant-admin's view of managers under /store/v1/admin/managers/*.
 *
 * Read shapes are kept loose (optional + index signatures) because the
 * backend may surface extra fields or nest things differently across
 * deployments — we render whatever is present rather than hard-failing.
 */

import { ManagerListMeta } from "./managers";

/* ─────────────────────────── Clients ─────────────────────────── */

export type WmClientStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "SUSPENDED"
  | "PENDING"
  | string;

/**
 * Client classification. The backend takes/returns a free-ish string; we keep
 * a known union for the UI filters but tolerate anything else.
 */
export type WmClientType = "FARMER" | "TRADER" | "PROCESSOR" | string;

/** A client row as returned by GET /manager/clients. */
export interface WmClient {
  /** Some backends omit `id` and use `clientId` as the UUID identifier. */
  id?: string;
  /** UUID identifier — what /manager/clients/{id} and deposits expect. */
  clientId?: string | null;
  /** Human-readable code, e.g. "CLT-2026-0001". */
  clientCode?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  /** Pre-joined display name when the backend provides it. */
  name?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  /** Backend detail endpoint returns the phone under `phone`. */
  phone?: string | null;
  type?: WmClientType | null;
  status?: WmClientStatus;
  occupation?: string | null;
  /**
   * Multi-commodity focus. Backend returns an array of `{ id, name }`
   * objects on `GET /manager/clients/:id` and on the create response.
   */
  focusCommodities?: { id: string; name?: string | null }[] | null;
  /** @deprecated Legacy single-commodity field — kept for tolerance with
   *  responses that pre-date the multi-commodity migration. */
  focusCommodityId?: string | null;
  /** @deprecated Legacy nested form of the single focus commodity. */
  focusCommodity?: string | { id?: string; name?: string } | null;
  residentialAddress?: string | null;
  bank?: {
    accountName?: string | null;
    accountNumber?: string | null;
    bankName?: string | null;
  } | null;
  nextOfKin?: {
    fullName?: string | null;
    address?: string | null;
    phone?: string | null;
    email?: string | null;
    relationship?: string | null;
  } | null;
  // Aggregates the list/detail endpoints attach
  receiptsCount?: number;
  totalReceipts?: number;
  activeReceipts?: number;
  totalWeightMt?: number;
  /** Canonical field on `/manager/clients` list rows. ISO timestamp, or
   *  `null` when the client has no deposits yet. */
  lastDeposit?: string | null;
  /** @deprecated Legacy alias for `lastDeposit` — kept so older list
   *  responses still render correctly until they're rolled forward. */
  lastDepositAt?: string | null;
  /** Sum of outstanding fees in `currency`. `null` when no fee policy resolves. */
  outstandingFee?: number | null;
  /** ISO 4217 currency code for `outstandingFee` (e.g. "NGN"). */
  currency?: string | null;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

/**
 * Receipt aggregates returned alongside the client detail. The backend
 * surfaces these under `receiptStats` with short keys
 * (`active`/`liened`/`cancelled`/`total`); older/other shapes used the
 * longer keys — we accept both.
 */
export interface WmClientReceiptStats {
  active?: number;
  liened?: number;
  total?: number;
  activeReceipts?: number;
  totalReceipts?: number;
  underLien?: number;
  cancelled?: number;
  activeWeightMt?: number;
  totalWeightMt?: number;
  outstandingFee?: number;
  [key: string]: unknown;
}

export type WmReceiptGroup = "ACTIVE" | "LIENED" | "CANCELLED";

/** A receipt row from GET /manager/clients/{id}/receipts. */
export interface WmClientReceipt {
  id: string;
  receiptNumber?: string | null;
  /** Legacy/alt key — kept for tolerance. */
  receiptCode?: string | null;
  status?: string | null;
  approvalStatus?: string | null;
  grade?: string | number | null;
  group?: WmReceiptGroup | string | null;
  isParent?: boolean;
  supersededAt?: string | null;
  childReceiptIds?: string[];
  commodity?: string | null;
  commodityName?: string | null;
  unit?: string | null;
  warehouse?: string | null;
  quantity?: number | string | null;
  netWeightMt?: number | null;
  rootReceiptId?: string | null;
  parentReceiptId?: string | null;
  dateIssued?: string | null;
  createdAt?: string | null;
  [key: string]: unknown;
}

export interface WmClientReceiptsParams {
  group?: WmReceiptGroup;
  search?: string;
  page?: string | number;
  limit?: string | number;
}

export interface WmClientReceiptsResponse {
  data: WmClientReceipt[];
  meta?: ManagerListMeta;
}

/** GET /manager/clients/stats — top-of-page client aggregates. */
export interface WmClientsStats {
  total?: number;
  active?: number;
  inactive?: number;
  [key: string]: unknown;
}

/**
 * Action items the WM owes against this client. Currently surfaces approved
 * withdrawals waiting on the WM's `/complete` dispatch. Loans go ACTIVE on
 * admin approval and don't need a separate physical-dispatch step.
 */
export interface WmClientActionNeeded {
  /** Count of APPROVED withdrawals awaiting this WM's dispatch. */
  withdrawalDispatches?: number;
  /** Sum for the page-level "Action needed" badge. */
  total?: number;
}

/** GET /manager/clients/{id} — client detail + receipt stats + action items. */
export interface WmClientDetail extends WmClient {
  /** Primary key used by the backend detail endpoint. */
  receiptStats?: WmClientReceiptStats;
  stats?: WmClientReceiptStats;
  receipts?: WmClientReceipt[];
  /** Outstanding work the WM owes against this client. */
  actionNeeded?: WmClientActionNeeded;
}

export interface WmClientListParams {
  search?: string;
  type?: string;
  status?: string;
  page?: string | number;
  limit?: string | number;
}

export interface WmClientListStats {
  total?: number;
  active?: number;
  inactive?: number;
  suspended?: number;
  newlyRegistered?: number;
  [key: string]: unknown;
}

export interface WmClientListResponse {
  data: WmClient[];
  meta?: ManagerListMeta;
  stats?: WmClientListStats;
}

/**
 * Create payload — mirrors POST /manager/clients. Optional fields are omitted
 * by sanitize before send, so empty form inputs don't overwrite with "".
 */
export interface CreateWmClientPayload {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  gender?: string;
  dateOfBirth?: string;
  type?: WmClientType;
  occupation?: string;
  description?: string;
  nationality?: string;
  stateOfOrigin?: string;
  lga?: string;
  nationalId?: string;
  residentialAddress?: string;
  /** New multi-commodity payload field — array of commodity UUIDs. */
  focusCommodityIds?: string[];
  profilePhotoUrl?: string;
  idDocumentUrl?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
  bankName?: string;
  nokFullName?: string;
  nokAddress?: string;
  nokPhone?: string;
  nokEmail?: string;
  nokRelationship?: string;
}

/** PATCH /manager/clients/{id} — no email / DOB / gender / docs (immutable). */
export type UpdateWmClientPayload = Partial<
  Omit<
    CreateWmClientPayload,
    "email" | "gender" | "dateOfBirth" | "profilePhotoUrl" | "idDocumentUrl"
  >
>;

/**
 * One-time login credentials returned by POST /manager/clients. Loose because
 * the backend may nest under `credentials` or flatten onto the root, and may
 * label the password / code field differently.
 */
export interface WmClientCredentials {
  clientId?: string;
  loginEmail?: string;
  email?: string;
  clientCode?: string;
  temporaryPassword?: string;
  /** Observed backend key for the one-time password. */
  tempPassword?: string;
  password?: string;
  expiresAt?: string;
  [key: string]: unknown;
}

export interface CreateWmClientResponse {
  client?: WmClient;
  credentials?: WmClientCredentials;
  // Some backends flatten credentials onto the response root.
  loginEmail?: string;
  email?: string;
  clientId?: string;
  clientCode?: string;
  temporaryPassword?: string;
  tempPassword?: string;
  [key: string]: unknown;
}

/* ─────────────────── Warehouses + commodities ────────────────── */

export interface WmAcceptedCommodity {
  /** The id used everywhere downstream (deposits, grading params). */
  id: string;
  commodityId?: string;
  name?: string | null;
  commodity?: string | null;
  code?: string | null;
  unitOfMeasure?: string | null;
  gradingLogic?: string | null;
  numberOfGrades?: number | null;
  [key: string]: unknown;
}

/** GET /manager/warehouses — warehouses assigned to the current manager. */
export interface WmWarehouse {
  id: string;
  name: string;
  code?: string | null;
  location?: string | null;
  state?: string | null;
  address?: string | null;
  capacityMt?: number | null;
  utilizedMt?: number | null;
  status?: string | null;
  acceptedCommodities?: WmAcceptedCommodity[];
  commodities?: WmAcceptedCommodity[];
  [key: string]: unknown;
}

/* ─────────────────── Commodity grading params ────────────────── */

export interface WmGradingParameter {
  id: string;
  name: string;
  unit: string;
  isDefective: boolean;
  thresholds: Record<string, number>;
  [key: string]: unknown;
}

/** GET /manager/commodities/{id}/grading-parameters */
export interface WmCommodityGradingParameters {
  commodityId: string;
  commodity?: string;
  unitOfMeasure?: string;
  gradingLogic?: string;
  numberOfGrades?: number;
  parameters: WmGradingParameter[];
}

/* ───────────────────────── Deposits ──────────────────────────── */

/**
 * POST /manager/deposits/preview-grading — stateless scoring of a candidate
 * deposit. Same `measurements` shape as `CreateWmDepositPayload` so the FE
 * can pass the in-progress form values through verbatim. Backend writes
 * nothing — pure scoring against the commodity's configured parameters.
 */
export interface WmDepositPreviewGradingPayload {
  commodityId: string;
  measurements: Record<string, number>;
}

export interface WmDepositPreviewParameterResult {
  name: string;
  value: number;
  /** Resolved grade band for the value, or "REJECTED" when no band accepts it. */
  grade: string;
  withinThreshold: boolean;
}

export interface WmDepositPreviewGradingResponse {
  commodityId: string;
  commodity?: string;
  numberOfGrades?: number;
  /** "Grade N" when accepted, "REJECTED" when any parameter fails. */
  computedGrade: string;
  /** Convenience flag — `false` when any per-parameter result fails. */
  acceptable: boolean;
  totalDefectivePct?: number;
  standardDeductionPct?: number;
  perParameter: WmDepositPreviewParameterResult[];
  /** Present (and populated) only when `acceptable === false`. */
  failingParameters?: string[];
}

export interface CreateWmDepositPayload {
  clientId: string;
  commodityId: string;
  warehouseId: string;
  quantity: number;
  /** Keyed by grading-parameter id (from the grading-parameters endpoint). */
  measurements: Record<string, number>;
  /** Optional — backend computes grade from measurements; sent if known. */
  grade?: string;
  dateOfDeposit?: string;
}

/** Loose — the created (PENDING_APPROVAL) receipt. */
export interface WmDeposit {
  id: string;
  receiptCode?: string | null;
  status?: string | null;
  grade?: string | number | null;
  gradingScores?: Record<string, unknown> | null;
  measurementsById?: Record<string, number> | null;
  [key: string]: unknown;
}

/* ───────────────────────── Helpers ───────────────────────────── */

export const WM_CLIENT_TYPE_OPTIONS: { value: WmClientType; label: string }[] =
  [
    { value: "FARMER", label: "Farmer" },
    { value: "TRADER", label: "Trader" },
    { value: "PROCESSOR", label: "Processor" },
  ];

export const WM_CLIENT_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  SUSPENDED: "Suspended",
  PENDING: "Pending",
};

export const wmClientFullName = (c: WmClient): string => {
  if (c.name && c.name.trim()) return c.name.trim();
  return [c.firstName, c.lastName]
    .filter((s): s is string => Boolean(s && s.trim()))
    .join(" ")
    .trim();
};

/** Human-readable code for display (e.g. "CLT-2026-0001"). */
export const wmClientCode = (c: WmClient): string =>
  (c.clientCode || c.id || c.clientId || "") as string;

/**
 * Stable UUID identifier used for routing, query keys, detail fetch and
 * deposits. Backend may surface it as `id` or `clientId`.
 */
export const wmClientId = (c: WmClient): string =>
  (c.id || c.clientId || "") as string;

/** ISO timestamp of the client's most recent deposit, accepting both the
 *  current (`lastDeposit`) and legacy (`lastDepositAt`) field names. */
export const wmClientLastDeposit = (c: WmClient): string | null =>
  c.lastDeposit ?? c.lastDepositAt ?? null;

/** Currency-aware formatter for a client's outstanding-fee row cell. Falls
 *  back to a "—" string when the fee is null and to the ₦ symbol when the
 *  currency code isn't set. */
export const wmClientOutstandingFee = (c: WmClient): string => {
  if (typeof c.outstandingFee !== "number") return "—";
  const code = (c.currency ?? "NGN").toUpperCase();
  const symbol =
    code === "USD" ? "$" : code === "EUR" ? "€" : code === "GBP" ? "£" : "₦";
  return `${symbol}${c.outstandingFee.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

/**
 * Normalise whatever shape the create endpoint returns into a single
 * credentials object — nested under `credentials` or flattened on the root.
 * The human code / id live on the response root, so merge them in.
 */
export const extractWmClientCredentials = (
  res: CreateWmClientResponse | undefined
): WmClientCredentials | null => {
  if (!res) return null;

  const root: Partial<WmClientCredentials> = {};
  if (typeof res.clientCode === "string") root.clientCode = res.clientCode;
  if (typeof res.clientId === "string") root.clientId = res.clientId;

  if (res.credentials && typeof res.credentials === "object") {
    return { ...root, ...res.credentials };
  }

  const { loginEmail, email, clientCode, temporaryPassword, tempPassword } =
    res;
  if (loginEmail || email || clientCode || temporaryPassword || tempPassword) {
    return {
      ...root,
      loginEmail,
      email,
      clientCode,
      temporaryPassword,
      tempPassword,
    };
  }
  return null;
};

/** Accepted commodities live under either key depending on backend. */
export const warehouseCommodities = (
  w?: WmWarehouse | null
): WmAcceptedCommodity[] => {
  if (!w) return [];
  if (Array.isArray(w.acceptedCommodities) && w.acceptedCommodities.length) {
    return w.acceptedCommodities;
  }
  if (Array.isArray(w.commodities)) return w.commodities;
  return [];
};

/* ───────────────── Receipt detail (node + lineage + ledger) ─────────────────
 * GET /manager/receipts/{id}
 * "Explicit receipt detail: node + provenance (path-to-root) + descendants
 *  + ledger timeline". Shapes kept loose pending the confirmed payload.
 */

export interface WmReceiptWarehouseRef {
  name?: string | null;
  location?: string | null;
}

export interface WmReceiptOwnerRef {
  id?: string | null;
  firstName?: string | null;
  lastName?: string | null;
}

/**
 * A receipt node anywhere in the lineage tree. Declared standalone (not
 * `Omit<WmClientReceipt>`) because TS `Omit` over a type with a string
 * index signature collapses every named property to `unknown`.
 */
export interface WmReceiptNode {
  id?: string;
  receiptNumber?: string | null;
  receiptCode?: string | null;
  status?: string | null;
  approvalStatus?: string | null;
  group?: string | null;
  isParent?: boolean;
  supersededAt?: string | null;
  quantity?: number | string | null;
  commodity?: string | null;
  commodityName?: string | null;
  unit?: string | null;
  grade?: string | number | null;
  /** Backend returns a nested object on detail; a string elsewhere. */
  warehouse?: string | WmReceiptWarehouseRef | null;
  owner?: WmReceiptOwnerRef | null;
  clientName?: string | null;
  clientCode?: string | null;
  rootReceiptId?: string | null;
  parentReceiptId?: string | null;
  createdAt?: string | null;
  depth?: number | null;
  [key: string]: unknown;
}

export interface WmReceiptProvenance {
  rootReceiptId?: string | null;
  parentReceiptId?: string | null;
  pathToRoot?: WmReceiptNode[];
}

export interface WmReceiptOrigin {
  sourceTxnType?: string | null;
  sourceTxnId?: string | null;
  sourceEvent?: { id?: string | null; eventType?: string | null } | null;
}

/** A single ledger / timeline entry on a receipt. */
export interface WmLedgerEntry {
  id?: string;
  eventType?: string | null;
  txnType?: string | null;
  txnId?: string | null;
  action?: string | null;
  type?: string | null;
  status?: string | null;
  description?: string | null;
  message?: string | null;
  actor?: string | null;
  actorRole?: string | null;
  quantity?: number | string | null;
  occurredAt?: string | null;
  createdAt?: string | null;
  timestamp?: string | null;
  metadata?: unknown;
  [key: string]: unknown;
}

export interface WmReceiptDetail extends WmReceiptNode {
  /** Some backends wrap the focused receipt; most return it inline. */
  node?: WmReceiptNode;
  receipt?: WmReceiptNode;
  /** Object on this backend ({ rootReceiptId, parentReceiptId, pathToRoot }). */
  provenance?: WmReceiptProvenance | WmReceiptNode[];
  pathToRoot?: WmReceiptNode[];
  ancestors?: WmReceiptNode[];
  origin?: WmReceiptOrigin;
  /** Receipts derived from this one. */
  descendants?: WmReceiptNode[];
  children?: WmReceiptNode[];
  /** Ledger / state-transition timeline. */
  timeline?: WmLedgerEntry[];
  ledger?: WmLedgerEntry[];
  ledgerTimeline?: WmLedgerEntry[];
}

/* ───────────────────── Client unified transactions ─────────────────────
 * GET /manager/clients/{id}/transactions?type=DEPOSIT|WITHDRAWAL|LOAN|TRADE
 */

export type WmTransactionType =
  | "DEPOSIT"
  | "WITHDRAWAL"
  | "LOAN"
  | "TRADE"
  | string;

export interface WmClientTransaction {
  id: string;
  type?: WmTransactionType | null;
  reference?: string | null;
  receiptNumber?: string | null;
  receiptId?: string | null;
  commodity?: string | null;
  warehouse?: string | null;
  quantity?: number | string | null;
  unit?: string | null;
  grade?: string | number | null;
  amount?: number | string | null;
  direction?: "IN" | "OUT" | string | null;
  status?: string | null;
  createdAt?: string | null;
  date?: string | null;
  [key: string]: unknown;
}

export interface WmClientTransactionsParams {
  type?: WmTransactionType;
  page?: string | number;
  limit?: string | number;
}

export interface WmClientTransactionsResponse {
  data: WmClientTransaction[];
  meta?: ManagerListMeta;
}

/* ─────────────────────────── Withdrawals ───────────────────────────
 * GET /manager/withdrawals (?tab, ?status, ?search, ?page, ?limit)
 * GET /manager/withdrawals/{id}   GET /manager/withdrawals/stats
 */

export type WmWithdrawalTab = "all" | "pending" | "completed";

export interface WmWithdrawal {
  id: string;
  withdrawalNumber?: string | null;
  withdrawalCode?: string | null;
  reference?: string | null;
  receiptNumber?: string | null;
  receiptId?: string | null;
  clientName?: string | null;
  clientCode?: string | null;
  name?: string | null;
  commodity?: string | null;
  warehouse?: string | null;
  quantity?: number | string | null;
  unit?: string | null;
  grade?: string | number | null;
  netWeightMt?: number | null;
  status?: string | null;
  requestedAt?: string | null;
  requestDate?: string | null;
  createdAt?: string | null;
  /** Storage fee components on the row — provisional at request, final at dispatch. */
  storageFee?: number;
  handlingFee?: number;
  totalFee?: number;
  currency?: string;
  /** Non-null once dispatch has billed the row. */
  feesBilledAt?: string | null;
  [key: string]: unknown;
}

/** Final fees the dispatch endpoint computes and returns on success. */
export interface WmWithdrawalFinalFees {
  storageFee?: number;
  handlingFee?: number;
  totalFee?: number;
  billedAt?: string | null;
  policy?: {
    id?: string;
    feeType?: string;
    rate?: number;
    billingFrequency?: string;
    currency?: string;
    scope?: string;
  };
}

export interface WmWithdrawalListParams {
  tab?: WmWithdrawalTab;
  status?: string;
  search?: string;
  page?: string | number;
  limit?: string | number;
}

export interface WmWithdrawalListResponse {
  data: WmWithdrawal[];
  meta?: ManagerListMeta;
}

/** GET /manager/withdrawals/stats — all / pending / approved / completed / rejected. */
export interface WmWithdrawalStats {
  all?: number;
  total?: number;
  pending?: number;
  approved?: number;
  completed?: number;
  rejected?: number;
  [key: string]: unknown;
}

export interface WmWithdrawalDetail extends WmWithdrawal {
  /** The receipt(s) this withdrawal draws from. */
  receiptLineage?: WmReceiptNode[];
  lineage?: WmReceiptNode[];
  receipt?: WmReceiptNode;
  ledger?: WmLedgerEntry[];
  ledgerTrail?: WmLedgerEntry[];
  timeline?: WmLedgerEntry[];
  reason?: string | null;
  plannedDate?: string | null;
  /**
   * Populated by the dispatch response (`POST /manager/withdrawals/:id/dispatch`)
   * or by the legacy `/withdrawals/:id/complete` alias — both return the same
   * recomputed fee block after billing.
   */
  finalFees?: WmWithdrawalFinalFees;
  [key: string]: unknown;
}

/* ─────────────────── Transaction reports (manager-wide) ───────────────────
 * GET /manager/transactions (?type, ?search, ?page, ?limit)
 * GET /manager/transactions/{type}/{id}  — record + lineage + ledger trail
 * GET /manager/transactions/stats        — total / deposit / pledges / dispatches
 */

export interface WmTransactionReport {
  id: string;
  transactionId?: string | null;
  reference?: string | null;
  status?: string | null;
  clientId?: string | null;
  clientName?: string | null;
  name?: string | null;
  counterparty?: string | null;
  date?: string | null;
  createdAt?: string | null;
  type?: WmTransactionType | null;
  commodity?: string | null;
  quantity?: number | string | null;
  unit?: string | null;
  receiptNumber?: string | null;
  receiptId?: string | null;
  [key: string]: unknown;
}

export interface WmTransactionReportParams {
  type?: WmTransactionType;
  search?: string;
  page?: string | number;
  limit?: string | number;
}

export interface WmTransactionReportListResponse {
  data: WmTransactionReport[];
  meta?: ManagerListMeta;
}

/** GET /manager/transactions/stats — top-of-page cards. */
export interface WmTransactionStats {
  totalTransaction?: number;
  totalDeposit?: number;
  totalPledges?: number;
  totalDispatches?: number;
  total?: number;
  deposit?: number;
  pledges?: number;
  dispatches?: number;
  withdrawal?: number;
  [key: string]: unknown;
}

/**
 * GET /manager/transactions/{type}/{id}
 * Returns a receipt-detail-shaped record (provenance + descendants +
 * timeline), so it carries the same lineage fields as WmReceiptDetail.
 */
export interface WmTransactionDetail extends WmTransactionReport {
  record?: Record<string, unknown>;
  approvalStatus?: string | null;
  group?: string | null;
  owner?: WmReceiptOwnerRef | null;
  warehouse?: string | WmReceiptWarehouseRef | null;
  origin?: WmReceiptOrigin;
  provenance?: WmReceiptProvenance | WmReceiptNode[];
  pathToRoot?: WmReceiptNode[];
  descendants?: WmReceiptNode[];
  receiptLineage?: WmReceiptNode[];
  lineage?: WmReceiptNode[];
  receipt?: WmReceiptNode;
  amount?: number | string | null;
  ledger?: WmLedgerEntry[];
  ledgerTrail?: WmLedgerEntry[];
  timeline?: WmLedgerEntry[];
}

/* ─────────────────────────── Commodities ───────────────────────────
 * GET /manager/commodities            — list (+ active volume), filters
 * GET /manager/commodities/{id}       — detail + summary
 */

export interface WmCommodity {
  id: string;
  name?: string | null;
  commodity?: string | null;
  unitOfMeasure?: string | null;
  unit?: string | null;
  activeVolume?: number | null;
  totalVolume?: number | null;
  [key: string]: unknown;
}

export interface WmCommodityListResponse {
  data: WmCommodity[];
  meta?: ManagerListMeta;
}

export interface WmCommodityDetail extends WmCommodity {
  summary?: {
    total?: number;
    withdrawn?: number;
    loaned?: number;
    traded?: number;
    [key: string]: unknown;
  };
  total?: number;
  withdrawn?: number;
  loaned?: number;
  traded?: number;
}

/* ───────── Commodity Management — receipts table + overview ─────────
 * GET /manager/commodity-receipts  (registered-receipt table)
 * GET /manager/commodity-stats     (overview cards)
 * Shapes kept loose pending the confirmed payloads.
 */

export interface WmCommodityReceipt {
  id: string;
  receiptNumber?: string | null;
  receiptCode?: string | null;
  receiptId?: string | null;
  clientName?: string | null;
  name?: string | null;
  commodity?: string | null;
  commodityName?: string | null;
  quantity?: number | string | null;
  unit?: string | null;
  netWeightMt?: number | null;
  grade?: string | number | null;
  status?: string | null;
  group?: string | null;
  dateIssued?: string | null;
  createdAt?: string | null;
  [key: string]: unknown;
}

export interface WmCommodityReceiptsParams {
  search?: string;
  status?: string;
  commodity?: string;
  commodityId?: string;
  page?: string | number;
  limit?: string | number;
}

export interface WmCommodityReceiptsResponse {
  data: WmCommodityReceipt[];
  meta?: ManagerListMeta;
}

/**
 * Per-unit / per-commodity quantity rows. The backend no longer conflates
 * mixed units into a single number — instead it returns the raw breakdown
 * and the frontend renders it honestly ("100 MT · 20 kg").
 */
export interface WmUnitQty {
  unit?: string;
  quantity?: number;
}

export interface WmCommodityQty extends WmUnitQty {
  commodityId?: string;
  name?: string;
}

export interface WmTotalVolume {
  byUnit?: WmUnitQty[];
  byCommodity?: WmCommodityQty[];
  deltaByUnit?: WmUnitQty[];
}

export interface WmValueDelta {
  value?: number;
  deltaLast2Months?: number;
}

/** GET /manager/commodity-stats — Total volume / deposit / withdrawal. */
export interface WmCommodityStats {
  totalVolume?: WmTotalVolume;
  totalDeposits?: WmValueDelta;
  totalWithdrawals?: WmValueDelta;
  // Legacy scalar fallbacks kept for tolerance during the rollout.
  totalVolumeMt?: number;
  totalDeposit?: number;
  totalWithdrawal?: number;
  unitOfMeasure?: string | null;
  [key: string]: unknown;
}

/* ─────────────────────── WM Dashboard ───────────────────────
 * GET /manager/dashboard — live, warehouse-scoped, DB-derived.
 */

export interface WmDashboardCard {
  value?: number;
  deltaLast2Months?: number;
}

export interface WmDashboard {
  cards?: {
    totalClients?: WmDashboardCard;
    /** Per-unit/per-commodity breakdown (replaces the old single MT number). */
    totalCommodity?: WmTotalVolume;
    /** Legacy single-MT field kept for tolerance during rollout. */
    totalCommodityMt?: WmDashboardCard;
    underLien?: WmDashboardCard;
    pendingWithdrawal?: WmDashboardCard;
  };
  receiptStatusOverview?: {
    active?: number;
    liened?: number;
    cancelled?: number;
  };
  storageDistribution?: {
    commodity?: string;
    unit?: string;
    quantity?: number;
    /** Legacy field kept for tolerance. */
    volumeMt?: number;
  }[];
  warehouseCapacityUtilization?: {
    id?: string;
    name?: string;
    capacityMt?: number;
    utilizedMt?: number;
  }[];
  commodityMovement?: {
    month?: string;
    deposits?: number;
    withdrawals?: number;
  }[];
  recentActivities?: {
    id?: string;
    type?: string;
    reference?: string;
    clientName?: string;
    commodity?: string;
    quantity?: number | string;
    status?: string;
    date?: string;
  }[];
  [key: string]: unknown;
}

/* ─────────────────── On-behalf-of: lookup + creation ───────────────────
 * Selection lookups (drive the create forms):
 *   GET  /manager/financiers
 *   GET  /manager/clients/:id/eligible-receipts
 *   GET  /manager/clients/:id/pledgeable-receipts?commodity=
 *
 * On-behalf creation (same DTOs as client-self):
 *   POST /manager/clients/:id/withdrawals  (CreateWithdrawalDto)
 *   POST /manager/clients/:id/loans        (CreateLoanDto)
 *   POST /manager/clients/:id/trades       (CreateTradeDto)
 *
 * The manager-facing receipt/financier shapes are subsets of the client-self
 * shapes — re-using the existing types keeps the consumer code unchanged.
 */

/** WM financier — backend uses shorter field names than client-self. */
export interface WmFinancierRaw {
  id: string;
  name: string;
  interestRate?: number;
  minTenure?: number;
  maxTenure?: number;
  approvalTime?: number;
  [key: string]: unknown;
}
