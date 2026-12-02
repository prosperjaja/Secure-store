/**
 * Compact naira amounts for the financier and platform surfaces
 * (`₦1.2B`, `₦48.5M`, `₦950,000`). The API sends Decimal-as-string.
 */
export const formatNaira = (value?: string | number | null): string => {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  if (Number.isNaN(n)) return "—";
  if (Math.abs(n) >= 1_000_000_000) return `₦${(n / 1_000_000_000).toFixed(1)}B`;
  if (Math.abs(n) >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`;
  return `₦${n.toLocaleString()}`;
};
