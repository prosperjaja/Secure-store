import {
  CalculateWithdrawalBreakdown,
  FeeBreakdown,
  WithdrawalFeePeriod,
  WithdrawalFeePolicy,
} from "../../api/types/withdrawals";

export interface FeeLine {
  label: string;
  amount: number;
}

const HUMAN_LABEL_OVERRIDES: Record<string, string> = {
  storageFee: "Storage fee",
  handlingFee: "Handling fee",
  vat: "VAT",
  tax: "Tax",
  processingFee: "Processing fee",
};

const humaniseKey = (key: string): string => {
  if (HUMAN_LABEL_OVERRIDES[key]) return HUMAN_LABEL_OVERRIDES[key];
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .replace(/^\s+|\s+$/g, "")
    .replace(/^./, (c) => c.toUpperCase());
};

/**
 * Keys we know are *charges* on the new structured breakdown — anything else
 * (`quantity`, `feePerUnit`, `unit`, `policy`, `period`) is provenance, not a
 * line on the receipt. Listed explicitly so a future server-side key like
 * `taxAmount` won't silently start rendering as a fee until we opt it in.
 */
const FEE_LINE_KEYS: ReadonlyArray<keyof CalculateWithdrawalBreakdown> = [
  "storageFee",
  "handlingFee",
];

export const toFeeLines = (
  breakdown: FeeBreakdown | null | undefined
): FeeLine[] => {
  if (!breakdown) return [];

  if (Array.isArray(breakdown)) {
    return breakdown
      .filter(
        (item): item is FeeLine =>
          !!item && typeof item.label === "string" && typeof item.amount === "number"
      )
      .map((item) => ({ label: item.label, amount: item.amount }));
  }

  // Structured breakdown — pick only the known fee keys so provenance fields
  // (`quantity`, `feePerUnit`, `policy`, `period`) don't get rendered as
  // bogus fee lines.
  const record = breakdown as Record<string, unknown>;
  const lines = FEE_LINE_KEYS.reduce<FeeLine[]>((acc, key) => {
    const v = record[key];
    if (typeof v === "number") acc.push({ label: humaniseKey(key), amount: v });
    return acc;
  }, []);
  if (lines.length > 0) return lines;

  // Legacy flat Record<string, number> — keep the old behaviour as a fallback
  // for any caller still emitting the pre-migration shape.
  return Object.entries(record)
    .filter(([, value]) => typeof value === "number")
    .map(([key, value]) => ({
      label: humaniseKey(key),
      amount: value as number,
    }));
};

export const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 2,
  }).format(amount);

const UNIT_LABELS: Record<string, string> = {
  METRIC_TON: "MT",
  METRIC_TONS: "MT",
  METRIC_TONNE: "MT",
  MT: "MT",
  KILOGRAM: "kg",
  KILOGRAMS: "kg",
  KG: "kg",
  LITER: "L",
  LITERS: "L",
  LITRE: "L",
  LITRES: "L",
  L: "L",
};

export const formatUnit = (unit?: string | null): string => {
  if (!unit) return "";
  const key = unit.toUpperCase();
  return UNIT_LABELS[key] ?? unit;
};

const CURRENCY_SYMBOLS: Record<string, string> = {
  NGN: "₦",
  USD: "$",
  EUR: "€",
  GBP: "£",
};

const currencySymbol = (code?: string | null): string =>
  CURRENCY_SYMBOLS[(code ?? "NGN").toUpperCase()] ?? "₦";

const FEE_TYPE_RATE_SUFFIX: Record<string, string> = {
  PER_MT_PER_MONTH: "per MT per month",
  PER_MT_PER_DAY: "per MT per day",
  PER_BAG_PER_WEEK: "per bag per week",
  FLAT_RATE: "flat",
};

const BILLING_FREQUENCY_VERBS: Record<string, string> = {
  DAILY: "billed daily",
  WEEKLY: "billed weekly",
  MONTHLY: "billed monthly",
  QUARTERLY: "billed quarterly",
  ANNUALLY: "billed annually",
};

/**
 * "₦450 per MT per day, billed daily, 4-day grace, 2% late penalty".
 * Trims off whichever pieces are missing so a sparse policy still renders
 * cleanly.
 */
export const formatPolicySummary = (
  policy?: WithdrawalFeePolicy | null
): string => {
  if (!policy) return "";
  const symbol = currencySymbol(policy.currency);
  const rate =
    typeof policy.rate === "number"
      ? `${symbol}${policy.rate.toLocaleString()}`
      : null;
  const suffix = policy.feeType
    ? FEE_TYPE_RATE_SUFFIX[policy.feeType] ??
      policy.feeType.toLowerCase().replace(/_/g, " ")
    : null;
  const billing = policy.billingFrequency
    ? BILLING_FREQUENCY_VERBS[policy.billingFrequency] ??
      `billed ${policy.billingFrequency.toLowerCase()}`
    : null;
  const grace =
    typeof policy.gracePeriodDays === "number"
      ? `${policy.gracePeriodDays}-day grace`
      : null;
  const penalty =
    typeof policy.latePenaltyPct === "number"
      ? `${policy.latePenaltyPct}% late penalty`
      : null;

  const headline = [rate, suffix].filter(Boolean).join(" ");
  const tail = [billing, grace, penalty].filter(Boolean).join(", ");
  return [headline, tail].filter(Boolean).join(", ");
};

const dayDiff = (from?: string | null, to?: string | null): number | null => {
  if (!from || !to) return null;
  const a = new Date(from).getTime();
  const b = new Date(to).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.max(0, Math.round((b - a) / 86_400_000));
};

const shortDate = (iso?: string | null): string | null => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

/** "Apr 15, 2026 → May 23, 2026 (38 days)" — returns "" when both ends are missing. */
export const formatPeriod = (period?: WithdrawalFeePeriod | null): string => {
  if (!period) return "";
  const from = shortDate(period.depositDate);
  const to = shortDate(period.throughDate);
  if (!from && !to) return "";
  const range = [from, to].filter(Boolean).join(" → ");
  const days = dayDiff(period.depositDate, period.throughDate);
  return days !== null ? `${range} (${days} day${days === 1 ? "" : "s"})` : range;
};
