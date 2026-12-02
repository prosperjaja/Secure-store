/**
 * Reference prices (secure-store-BE `commodity-prices`, batch 2D §1, MT-01).
 * Valuations multiply by these: pledge values are taken at pledge time,
 * lien and stock values use the current price. Tenant admins only; each
 * organisation prices its own commodities.
 */

/** BE `MeasurementUnit` (Prisma enum). */
export type MeasurementUnit =
  | "METRIC_TON"
  | "KILOGRAM"
  | "METER"
  | "BAG"
  | "UNIT"
  | "LITRE";

/** One price row. Rows are never edited: a new price adds a row. */
export interface ReferencePrice {
  id: string;
  /** Decimal string with 2 places, e.g. "450000.00". */
  pricePerUnit: string;
  /** The unit the price is per; the commodity's own unit when it was set. */
  unit: MeasurementUnit | string;
  /** "NGN". */
  currency: string;
  /** ISO timestamp the price applies from. */
  effectiveFrom: string;
  /** "MANUAL" for a price a tenant admin set. */
  source: string;
  setBy: { id: string; name: string };
  createdAt: string;
}

/** GET /admin/reference-prices: one row per commodity, by name. */
export interface ReferencePriceItem {
  commodityId: string;
  name: string;
  code: string | null;
  unit: MeasurementUnit;
  /** The price in effect now; null when the commodity has none. */
  current: ReferencePrice | null;
  /** The next price to take effect, or null. A commodity with only a
   *  future price has `current: null` and a `next`. */
  next?: ReferencePrice | null;
}

export interface ReferencePriceList {
  items: ReferencePriceItem[];
  total: number;
  /** How many commodities have no current price (scheduled or not). */
  unpriced: number;
}

/** GET /admin/reference-prices?commodityId= */
export interface ReferencePriceDetail {
  commodity: {
    id: string;
    name: string;
    code: string | null;
    unit: MeasurementUnit;
  };
  current: ReferencePrice | null;
  /** Prices set to start later, soonest first. Of two with the same
   *  start, the one set later applies. */
  scheduled: ReferencePrice[];
  /** Prices that have started, latest first; the first is `current`. */
  history: ReferencePrice[];
}

/** PUT /admin/reference-prices (BE `SetReferencePriceDto`). */
export interface SetReferencePricePayload {
  commodityId: string;
  /** A JSON number: positive, at most 2 decimals, at most 1e15. */
  pricePerUnit: number;
  /** Must be the commodity's own unit, or 400 PRICE_UNIT_MISMATCH. */
  unit: MeasurementUnit;
  currency?: typeof REFERENCE_PRICE_CURRENCY;
  /** `YYYY-MM-DD`, not in the past. Leave it out to start now. */
  effectiveFrom?: string;
}

/** DELETE /admin/reference-prices/:id: a scheduled price, before it
 *  starts. One in effect answers 409 PRICE_ALREADY_EFFECTIVE. */
export interface CancelReferencePriceResponse {
  id: string;
  cancelled: boolean;
}

/** The one currency prices are set in (BE `PRICE_CURRENCIES`). */
export const REFERENCE_PRICE_CURRENCY = "NGN" as const;

/** BE limits: Decimal(20,2), `@Max(1e15)`. */
export const REFERENCE_PRICE_LIMITS = {
  maxPrice: 1e15,
  maxDecimals: 2,
} as const;

/** The detail returns at most this many rows (scheduled + history). */
export const REFERENCE_PRICE_HISTORY_CAP = 100;
