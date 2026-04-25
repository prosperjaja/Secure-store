import { FeeBreakdown } from "../../api/types/withdrawals";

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

export const toFeeLines = (breakdown: FeeBreakdown | null | undefined): FeeLine[] => {
  if (!breakdown) return [];

  if (Array.isArray(breakdown)) {
    return breakdown
      .filter(
        (item): item is FeeLine =>
          !!item && typeof item.label === "string" && typeof item.amount === "number"
      )
      .map((item) => ({ label: item.label, amount: item.amount }));
  }

  return Object.entries(breakdown)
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
