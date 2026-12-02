import { useEffect, useState } from "react";

import { TradePartyRef } from "../../api/types/trades";
import { formatDateTime, formatUnitSingular } from "../../lib/format";
import { NumberInputValue, parseNumberInput } from "../../lib/number-input";

/** Days a listing stays open: the backend's TRADE_LISTING_TTL_DAYS default. */
export const LISTING_DAYS = 14;

/** Listings due to end within this window are flagged. */
export const ENDING_SOON_MS = 3 * 24 * 60 * 60 * 1000;

type NameParts = {
  [K in keyof Pick<TradePartyRef, "firstName" | "lastName">]?: string | null;
};

export const personName = (p?: NameParts | null): string =>
  [p?.firstName, p?.lastName].filter(Boolean).join(" ").trim() || "—";

/** `₦450,000`, `₦1,250.50`: kobo only when there are any. */
export const formatNaira = (value?: number | null): string => {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  const hasKobo = Math.round(Math.abs(value) * 100) % 100 !== 0;
  return `₦${value.toLocaleString("en-NG", {
    minimumFractionDigits: hasKobo ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
};

/** What one price buys: `METRIC_TON` → "MT", `BAG` → "bag". */
export const priceUnit = (unit?: string | null): string =>
  formatUnitSingular(unit) || "unit";

/** "per MT", "per bag". */
export const perUnit = (unit?: string | null) => `per ${priceUnit(unit)}`;

/** The backend takes a price above zero with at most 2 decimal places. */
export const PRICE_DECIMALS = 2;

const hasAtMostTwoDecimals = (n: number) =>
  Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;

/** Field error for a typed price, or null (blank is left to the button). */
export const priceError = (v: NumberInputValue | null | undefined) => {
  const n = parseNumberInput(v);
  if (n === null) return null;
  if (n <= 0) return "Enter a price above zero";
  if (!hasAtMostTwoDecimals(n)) return "Use at most 2 decimal places";
  return null;
};

/** The price typed, or null while it isn't one the backend accepts. */
export const parsePrice = (
  v: NumberInputValue | null | undefined
): number | null => {
  const n = parseNumberInput(v);
  return n !== null && priceError(n) === null ? n : null;
};

/**
 * quantity × price, rounded half up to kobo like the backend, in integer
 * arithmetic so the review shows the exact total that gets stored.
 */
export const listingTotal = (quantity: number, price: number): number => {
  const milli = BigInt(Math.round(quantity * 1000));
  const kobo = BigInt(Math.round(price * 100));
  return Number((milli * kobo + BigInt(500)) / BigInt(1000)) / 100;
};

/** Re-renders every `intervalMs` so relative times ("ends in 2 hours") stay true. */
export const useNow = (intervalMs = 60_000): number => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(t);
  }, [intervalMs]);
  return now;
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** "40 min", "5 hours", "2 days". */
const timeLeft = (ms: number) => {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(ms / 3_600_000);
  if (hours < 24) return plural(hours, "hour");
  return plural(Math.floor(hours / 24), "day");
};

export interface ListingEnd {
  /** Chip text: "Ends 8 Oct", "Ends in 2 days", "Ended". */
  label: string;
  /** Within ENDING_SOON_MS of the end. */
  soon: boolean;
  ended: boolean;
  /** "8 Oct 2026, 14:05", for titles and detail rows. */
  full: string;
  /** "in 12 days" while open. */
  relative: string | null;
}

/** When a listing ends, relative to `now`. */
export const listingEnd = (
  expiresAt: string | null | undefined,
  now: number
): ListingEnd => {
  const t = expiresAt ? new Date(expiresAt).getTime() : NaN;
  if (Number.isNaN(t)) {
    return {
      label: "No end date",
      soon: false,
      ended: false,
      full: "No end date",
      relative: null,
    };
  }
  const ms = t - now;
  const full = formatDateTime(expiresAt);
  if (ms <= 0) {
    return { label: "Ended", soon: false, ended: true, full, relative: null };
  }
  const relative = `in ${timeLeft(ms)}`;
  if (ms <= ENDING_SOON_MS) {
    return { label: `Ends ${relative}`, soon: true, ended: false, full, relative };
  }
  const d = new Date(t);
  const sameYear = d.getFullYear() === new Date(now).getFullYear();
  const short = d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  return { label: `Ends ${short}`, soon: false, ended: false, full, relative };
};
