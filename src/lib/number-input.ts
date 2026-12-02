/**
 * Mantine's NumberInput emits a string while a number is half-typed ("0.",
 * "12.") and a number once it parses. Keep that raw value in form state —
 * turning the string into "" wipes the field mid-typing — and parse it when
 * reading.
 */
export type NumberInputValue = number | string;

/** The number typed, or null when blank or not a number yet. */
export const parseNumberInput = (
  v: NumberInputValue | null | undefined
): number | null => {
  if (v === null || v === undefined) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const t = v.trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

export const isBlankNumberInput = (
  v: NumberInputValue | null | undefined
): boolean => v === null || v === undefined || String(v).trim() === "";
