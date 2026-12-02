/**
 * The marketplace (secure-store-BE `src/trades`, FLOW-06 / decision D-9).
 * A seller lists a whole receipt at a price per unit; the receipt is held
 * until the listing sells, the seller delists it, or it lapses after 14
 * days (TRADE_LISTING_TTL_DAYS).
 */

export type TradeStatus =
  | "LISTED"
  | "PENDING_SETTLEMENT"
  | "SETTLED"
  | "CANCELLED";

/** A seller or buyer as the trade routes send them. */
export interface TradePartyRef {
  id: string;
  firstName: string;
  lastName: string;
}

/** One open listing: `GET /trades/listings` (newest first, at most 200). */
export interface TradeListing {
  id: string;
  reference: string;
  /** The held receipt the listing is on. */
  receiptNumber: string;
  commodityName: string;
  /** The commodity's unit of measure, e.g. `METRIC_TON`. */
  unit: string;
  warehouse: { id: string; name: string };
  quantity: number;
  /** Naira per unit. 0 only on listings made before sellers set prices. */
  pricePerUnit: number;
  totalPrice: number;
  seller: TradePartyRef;
  status: TradeStatus | string;
  /** When the listing lapses. Null on listings made before expiry existed. */
  expiresAt: string | null;
  createdAt: string;
}

/**
 * `POST /trades` (client) and `POST /manager/clients/:id/trades` (on
 * behalf): the same body. The whole receipt is listed.
 */
export interface CreateTradePayload {
  receiptId: string;
  /** Naira per unit of the commodity: above zero, at most 2 decimals. */
  pricePerUnit: number;
  /** The client's PIN, when they list their own receipt with 2FA on. */
  pin?: string;
  /** The one-time code for this receipt: the client's own with 2FA on, and
   *  always the client's when a manager lists for them. */
  otp?: string;
}

export interface CreateTradeResponse {
  id: string;
  reference: string;
  status: TradeStatus | string;
  quantity: number;
  pricePerUnit: number;
  /** quantity × pricePerUnit, rounded to kobo. */
  totalPrice: number;
  /** The commodity's unit of measure, e.g. `METRIC_TON`. */
  unit?: string;
  /** When the listing lapses: authoritative (14 days today,
   *  TRADE_LISTING_TTL_DAYS). */
  expiresAt?: string | null;
  /** The held receipt the listing sits on (a new number split from the
   *  receipt the seller picked). */
  listedReceipt: string;
}

/** `POST /trades/:id/cancel`: the seller delisting, or a tenant admin. */
export interface CancelTradeResponse {
  id: string;
  status: TradeStatus | string;
}

export interface SettleTradePayload {
  buyerId: string;
}

export interface SettleTradeResponse {
  id: string;
  reference: string;
  status: TradeStatus | string;
  /** The buyer's name. */
  newOwner: string;
}

/**
 * `GET /trades/:id`. A client gets it only for trades they sold or bought
 * (404 otherwise), so the marketplace shows other sellers' listings from
 * the listing row instead.
 */
export interface TradeDetail {
  id: string;
  reference: string;
  status: TradeStatus | string;
  quantity: number;
  pricePerUnit: number;
  totalPrice: number;
  /** The seller's receipt, even when a buyer asks. */
  receipt: {
    id: string;
    receiptNumber: string;
    commodity: string;
    warehouse: string;
  };
  seller: TradePartyRef & { email?: string };
  buyer: (TradePartyRef & { email?: string }) | null;
  /** The commodity's unit of measure. */
  unit?: string;
  /** When the listing lapses (or lapsed). */
  expiresAt?: string | null;
  settledAt: string | null;
  createdAt: string;
  updatedAt: string;
}
