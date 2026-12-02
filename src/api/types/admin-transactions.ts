/**
 * Tenant-admin transactions report types.
 * Mirrors GET /store/v1/admin/transactions — now consolidated through
 * WarehouseManagerService.listTransactions, so the shape is a lightweight
 * flat row and DEPOSITs are surfaced alongside withdrawals, loans, trades.
 */

export type AdminTransactionType = "DEPOSIT" | "WITHDRAWAL" | "LOAN" | "TRADE";

export type AdminTransactionStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "COMPLETED"
  | "CANCELLED"
  | "FAILED"
  | "SUCCESS";

export interface AdminTransaction {
  id: string;
  type: AdminTransactionType | string;
  reference?: string | null;
  status?: AdminTransactionStatus | string | null;

  clientId?: string | null;
  clientName?: string | null;

  commodity?: string | null;
  commodityId?: string | null;
  quantity?: number | string | null;
  /** The receipt's unit, e.g. METRIC_TON (batch 2D, API-06). */
  unit?: string | null;

  receiptId?: string | null;
  receiptNumber?: string | null;

  warehouseId?: string | null;
  /** On every row since batch 2D (API-08). */
  warehouseName?: string | null;

  counterparty?: string | null;

  date?: string | null;

  [key: string]: unknown;
}

export interface AdminTransactionListMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

export interface AdminTransactionListResponse {
  data: AdminTransaction[];
  meta?: AdminTransactionListMeta;
}

export interface AdminTransactionListParams {
  type?: AdminTransactionType;
  warehouseId?: string;
  clientId?: string;
  /** ISO date string e.g. 2025-01-01 */
  from?: string;
  /** ISO date string e.g. 2025-12-31 */
  to?: string;
  /** Matches the reference, the client's name or the commodity (R-17). */
  search?: string;
  page?: string | number;
  limit?: string | number;
}

export const ADMIN_TRANSACTION_TYPE_LABELS: Record<
  AdminTransactionType,
  string
> = {
  DEPOSIT: "Deposit",
  WITHDRAWAL: "Withdrawal",
  LOAN: "Loan",
  TRADE: "Trade",
};

/* ──────────── Helpers ──────────── */

export const transactionClientName = (t: AdminTransaction): string =>
  (t.clientName && t.clientName.trim()) || "—";

/** Warehouse display name, from the row. Never falls back to the raw id. */
export const transactionWarehouseLabel = (t: AdminTransaction): string =>
  (t.warehouseName && t.warehouseName.trim()) || "—";

export const transactionCommodityName = (t: AdminTransaction): string =>
  (t.commodity && t.commodity.trim()) || "—";

export const transactionCounterparty = (t: AdminTransaction): string =>
  (t.counterparty && t.counterparty.trim()) || "—";
