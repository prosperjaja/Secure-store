import { formatUnit } from "./format";
import { NumberInputValue, parseNumberInput } from "./number-input";

/**
 * The backend's quantity rule (phase 1, INT-03): receipts are stored to 3
 * decimal places and anything finer is refused, never rounded. Bags and
 * units only come whole (400 `QUANTITY_PRECISION`). Every quantity that
 * reaches a receipt follows it: pledges, release lines, withdrawals,
 * deposits and deposit edits.
 */
export const QUANTITY_DECIMALS = 3;

/** BE `WHOLE_UNITS`, plus the plural spellings some responses use. */
const WHOLE_UNITS = new Set(["BAG", "BAGS", "UNIT", "UNITS"]);

export const isWholeUnit = (unit?: string | null): boolean =>
  Boolean(unit && WHOLE_UNITS.has(unit.trim().toUpperCase()));

/** Mantine `NumberInput` props that stop a disallowed quantity being typed. */
export const quantityInputProps = (unit?: string | null) =>
  isWholeUnit(unit)
    ? { allowDecimal: false, allowNegative: false }
    : { decimalScale: QUANTITY_DECIMALS, allowNegative: false };

/** Decimal places a number actually has (1.25 → 2, 1e-7 → 7). */
const decimalPlaces = (n: number): number => {
  const m = /^-?\d*(?:\.(\d+))?(?:e([+-]\d+))?$/i.exec(String(n));
  if (!m) return Number.POSITIVE_INFINITY;
  return Math.max(0, (m[1]?.length ?? 0) - Number(m[2] ?? 0));
};

/**
 * Field error for a quantity that breaks the rule, or null. Blank and
 * non-numeric values are left to the form's own required/number checks.
 */
export const quantityPrecisionError = (
  value: NumberInputValue | null | undefined,
  unit?: string | null
): string | null => {
  const n = parseNumberInput(value);
  if (n === null) return null;
  if (isWholeUnit(unit) && !Number.isInteger(n)) {
    return `Use a whole number of ${formatUnit(unit) || "units"}`;
  }
  if (decimalPlaces(n) > QUANTITY_DECIMALS) {
    return `Use at most ${QUANTITY_DECIMALS} decimal places`;
  }
  return null;
};

/**
 * The decimal string the pledge and release endpoints expect
 * (`^\d+(\.\d{1,3})?$`): "2." → "2", "0.50" → "0.5". Assumes the value
 * already passed `quantityPrecisionError`.
 */
export const toQuantityString = (value: NumberInputValue): string => {
  const n = parseNumberInput(value) ?? 0;
  return n.toFixed(QUANTITY_DECIMALS).replace(/\.?0+$/, "");
};
