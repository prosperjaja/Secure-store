import { ReceiptListItem, ReceiptPagination } from "./receipts";

/**
 * GET /commodities/mine — one row per commodity the client owns at least
 * one IN_SYSTEM receipt for. Backend filters to `IN_SYSTEM_STATUSES`
 * (ACTIVE + PENDING_APPROVAL + HELD_*) so SPLIT parents and terminal
 * states (WITHDRAWN, TRADED_OUT, …) never inflate the totals.
 *
 * Invariant the backend enforces:
 *   totalQuantity = availableQuantity + lockedQuantity + pendingQuantity
 */
export interface ClientCommodity {
  id: string;
  name: string;
  /** Sum across IN_SYSTEM_STATUSES — what the client still owns. */
  totalQuantity: number;
  /** ACTIVE only — what they can transact on right now. */
  availableQuantity: number;
  /** HELD_WITHDRAWAL + HELD_LOAN + HELD_TRADE — in-flight actions. */
  lockedQuantity?: number;
  /** PENDING_APPROVAL — deposits the WM filed but tenant admin hasn't approved yet. */
  pendingQuantity?: number;
  unit?: string;
  iconUrl?: string;
}

/**
 * GET /commodities/:id/overview — same quantity surface as the list row,
 * plus an `activeReceiptCount` field that drives the "Active Receipts" tile.
 */
export interface CommodityOverview {
  id: string;
  name: string;
  totalQuantity: number;
  availableQuantity: number;
  lockedQuantity?: number;
  pendingQuantity?: number;
  /** Count of ACTIVE receipts for this commodity — matches the UI tile. */
  activeReceiptCount?: number;
  unit?: string;
}

export interface CommodityReceiptsParams {
  page?: number | string;
  search?: string;
  limit?: number | string;
}

export type CommodityReceiptsResponse =
  | ReceiptListItem[]
  | { items: ReceiptListItem[]; pagination?: ReceiptPagination }
  | { data: ReceiptListItem[]; meta?: ReceiptPagination };
