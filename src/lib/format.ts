/**
 * Display formatters shared across screens. Backend enums and numbers go
 * through here so units, dates and quantities read the same everywhere.
 */

const UNIT_LABELS: Record<string, string> = {
  METRIC_TON: "MT",
  METRIC_TONS: "MT",
  METRIC_TONNE: "MT",
  MT: "MT",
  KILOGRAM: "kg",
  KILOGRAMS: "kg",
  KG: "kg",
  GRAM: "g",
  LITER: "L",
  LITERS: "L",
  LITRE: "L",
  LITRES: "L",
  L: "L",
  BAG: "bags",
  BAGS: "bags",
  UNIT: "units",
  PIECE: "pcs",
  PIECES: "pcs",
  METER: "m",
  METRE: "m",
};

const UNIT_SINGULAR: Record<string, string> = {
  BAG: "bag",
  BAGS: "bag",
  UNIT: "unit",
  PIECE: "piece",
  PIECES: "piece",
  LITRE: "litre",
  LITRES: "litre",
  LITER: "litre",
  LITERS: "litre",
};

/** A unit after "per": `per MT`, `per bag`, `per unit`. */
export const formatUnitSingular = (unit?: string | null): string => {
  if (!unit) return "";
  return UNIT_SINGULAR[unit.toUpperCase()] ?? formatUnit(unit);
};

/** Backend unit code → short display unit (`METRIC_TON` → `MT`). */
export const formatUnit = (unit?: string | null): string => {
  if (!unit) return "";
  const key = unit.toUpperCase();
  return UNIT_LABELS[key] ?? unit.toLowerCase().replace(/_/g, " ");
};

/** Quantity with grouping; accepts the Decimal-as-string the API sometimes sends. */
export const formatQty = (
  q: number | string | null | undefined,
  maxFractionDigits = 3
): string => {
  if (q === null || q === undefined || q === "") return "—";
  const n = typeof q === "number" ? q : Number(q);
  if (Number.isNaN(n)) return String(q);
  return n.toLocaleString(undefined, { maximumFractionDigits: maxFractionDigits });
};

/** `12.5 MT` style quantity + unit. */
export const formatQtyUnit = (
  q: number | string | null | undefined,
  unit?: string | null
) => {
  const v = formatQty(q);
  const u = formatUnit(unit);
  return v === "—" || !u ? v : `${v} ${u}`;
};

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** `22 Jul 2026` — unambiguous across locales, unlike 22/07/2026. A bare
 *  `2026-07-22` is a calendar date, so it reads the same in every time
 *  zone. */
export const formatDate = (v?: string | Date | null): string => {
  if (!v) return "—";
  const d = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(typeof v === "string" && DATE_ONLY.test(v) ? { timeZone: "UTC" } : {}),
  });
};

/**
 * The last day an exclusive end covers. The backend's coverage ends
 * (`feeLockedThrough`, a fee quote's `throughDate`) are midnight UTC at the
 * start of the next day, so a fee paid through 22 May ends at "23 May,
 * 00:00" and must read 22 May (R-19). Days are UTC days, as the backend
 * counts them.
 */
export const formatEndDay = (v?: string | Date | null): string => {
  if (!v) return "—";
  const d = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return new Date(d.getTime() - 1).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

/** `22 Jul 2026, 14:05` */
export const formatDateTime = (v?: string | Date | null): string => {
  if (!v) return "—";
  const d = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

/** Signed delta for badges: `+12`, `−3`, `0`. */
export const formatDelta = (n?: number | null, unit?: string | null) => {
  if (!n) return unit ? `+0 ${formatUnit(unit)}` : "+0";
  const sign = n > 0 ? "+" : "−";
  const body = formatQty(Math.abs(n));
  return unit ? `${sign}${body} ${formatUnit(unit)}` : `${sign}${body}`;
};
