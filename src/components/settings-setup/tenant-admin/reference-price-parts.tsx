"use client";

import clsx from "clsx";
import dayjs from "dayjs";

import { formatDate, formatUnit } from "../../../lib/format";
import { REFERENCE_PRICE_CURRENCY } from "../../../api/types/reference-prices";

/**
 * Shared pieces for the reference-price panel, drawer and modal: money and
 * unit wording, day maths for "effective from", and the small marks the
 * three surfaces have in common.
 */

const CURRENCY_SYMBOL: Record<string, string> = { NGN: "₦" };

/**
 * `"450000.00"` → `₦450,000`, `"450000.5"` → `₦450,000.50`. Works on the
 * decimal string itself, so large prices stay exact.
 */
export const formatPrice = (
  value: string | number | null | undefined,
  currency: string = REFERENCE_PRICE_CURRENCY,
): string => {
  if (value === null || value === undefined || value === "") return "—";
  const raw = typeof value === "number" ? value.toFixed(2) : value.trim();
  const m = raw.match(/^(-?)(\d+)(?:\.(\d+))?$/);
  if (!m) return "—";
  const [, sign, int, frac = ""] = m;
  const grouped = int
    .replace(/^0+(?=\d)/, "")
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const cents = frac.padEnd(2, "0").slice(0, 2);
  const symbol = CURRENCY_SYMBOL[currency] ?? `${currency} `;
  return `${sign}${symbol}${grouped}${cents === "00" ? "" : `.${cents}`}`;
};

const SINGULAR: Record<string, string> = { bags: "bag", units: "unit" };

/** The unit after "per": `MT`, `kg`, `bag`, `L`, `unit`, `m`. */
export const unitLabel = (unit?: string | null) => {
  const u = formatUnit(unit);
  return SINGULAR[u] ?? u;
};

const UNIT_NAMES: Record<string, string> = {
  METRIC_TON: "metric tonnes (MT)",
  KILOGRAM: "kilograms (kg)",
  BAG: "bags",
  UNIT: "units",
  LITRE: "litres (L)",
  METER: "metres (m)",
};

/** The unit a commodity is counted in, in words. */
export const unitName = (unit?: string | null) =>
  (unit && UNIT_NAMES[unit.toUpperCase()]) || formatUnit(unit);

/** `₦450,000 per MT` */
export const priceWithUnit = (
  value: string | number | null | undefined,
  unit?: string | null,
  currency?: string,
) => `${formatPrice(value, currency)} per ${unitLabel(unit)}`;

/** Percentage change between two prices; null without a usable base. */
export const priceChangePct = (
  from: string | number | null | undefined,
  to: string | number | null | undefined,
): number | null => {
  const a = Number(from);
  const b = Number(to);
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0) return null;
  return ((b - a) / a) * 100;
};

/** `+7.1%`, `−2.35%`, `+140%`, `0%`; `7.1%` when unsigned. */
export const formatPct = (pct: number, signed = true) => {
  const abs = Math.abs(pct);
  const digits = abs >= 100 ? 0 : abs >= 1 ? 1 : 2;
  let body = abs.toFixed(digits);
  if (body.includes(".")) body = body.replace(/\.?0+$/, "");
  if (Number(body) === 0) return "0%";
  if (!signed) return `${body}%`;
  return `${pct > 0 ? "+" : "−"}${body}%`;
};

/* ───── Days ───── */

/** Today on this device, `YYYY-MM-DD`. */
export const todayIso = () => dayjs().format("YYYY-MM-DD");

/**
 * The `YYYY-MM-DD` a stored start falls on in UTC. The backend reads a
 * picked date as UTC midnight, so this is the day that was picked.
 */
export const utcDay = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
};

/**
 * A typed `DD/MM/YYYY` (or with `-` or `.`) as `YYYY-MM-DD`, or null when
 * it isn't a real day. DateInput's own parser needs dayjs's
 * customParseFormat, which the app doesn't load, and then reads
 * `01/10/2026` as 10 January.
 */
export const parseTypedDay = (input: string): string | null => {
  const m = input.trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (!m) return null;
  const iso = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return dayjs(iso).format("YYYY-MM-DD") === iso ? iso : null;
};

/** A picked `YYYY-MM-DD` as `1 Oct 2026` (read as a local day). */
export const formatDay = (day: string) => formatDate(dayjs(day).toDate());

/** Whole days from today to the day `iso` falls on (negative if past). */
export const daysFromToday = (iso: string) =>
  dayjs(iso).startOf("day").diff(dayjs().startOf("day"), "day");

/** `today`, `tomorrow`, `in 5 days`. */
export const relativeDays = (days: number) =>
  days <= 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;

/**
 * Latest start first. Of two starting at the same moment, the one set
 * later comes first: it's the one that applies.
 */
export const byStartDesc = (
  a: { effectiveFrom: string; createdAt?: string },
  b: { effectiveFrom: string; createdAt?: string },
) =>
  new Date(b.effectiveFrom).getTime() - new Date(a.effectiveFrom).getTime() ||
  new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime();

/** Two starts at the same moment: the later-set price replaces the other. */
export const sameStart = (a: string, b: string) =>
  new Date(a).getTime() === new Date(b).getTime();

/* ───── Copy ───── */

/** The nudge: why a missing price matters. */
export const unpricedNudge = (count: number) =>
  count === 1
    ? "1 commodity has no price yet, so pledges and liens on it show no value."
    : `${count} commodities have no price yet, so pledges and liens on them show no value.`;

/* ───── Marks ───── */

const initialOf = (name: string) => name.trim().charAt(0).toUpperCase() || "•";

/** Commodity initial on a tile: pine when priced, amber when not. */
export const CommodityMark = ({
  name,
  priced,
  size = "md",
}: {
  name: string;
  priced: boolean;
  size?: "md" | "lg";
}) => (
  <span
    aria-hidden
    className={clsx(
      "inline-flex shrink-0 items-center justify-center rounded-xl font-semibold ring-1 ring-inset transition-transform duration-300 group-hover:scale-105",
      size === "lg" ? "h-11 w-11 text-base" : "h-9 w-9 text-sm",
      priced
        ? "bg-gradient-to-br from-brand-50 to-brand-100 text-brand-700 ring-brand-200/70"
        : "bg-gradient-to-br from-warning-50 to-warning-100 text-warning-700 ring-warning-200",
    )}
  >
    {initialOf(name)}
  </span>
);

/** `+7.1%` chip. Neutral: a price moving isn't good or bad news. */
export const ChangeChip = ({
  pct,
  className,
}: {
  pct: number;
  className?: string;
}) => (
  <span
    className={clsx(
      "relative inline-flex items-center gap-0.5 whitespace-nowrap rounded-md bg-gray-100 px-1.5 py-0.5 text-xs font-medium tabular-nums text-gray-700",
      className,
    )}
  >
    {pct !== 0 && <span aria-hidden>{pct > 0 ? "↑" : "↓"}</span>}
    <span className="sr-only">{pct > 0 ? "up " : pct < 0 ? "down " : ""}</span>
    {formatPct(pct, false)}
  </span>
);
