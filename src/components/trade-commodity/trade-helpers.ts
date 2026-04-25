import { TradeBuyer, TradeSeller, TradeUserRef } from "../../api/types/trades";

const isUserRef = (value: unknown): value is TradeUserRef =>
  !!value &&
  typeof value === "object" &&
  "id" in (value as Record<string, unknown>);

export const formatPersonName = (
  value: TradeSeller | TradeBuyer | undefined
): string => {
  if (!value) return "—";
  if (typeof value === "string") return value || "—";
  if (isUserRef(value)) {
    const full = [value.firstName, value.lastName].filter(Boolean).join(" ").trim();
    if (full) return full;
    if (value.email) return value.email.split("@")[0];
    return value.id;
  }
  return "—";
};

export const personId = (
  value: TradeSeller | TradeBuyer | undefined
): string | null => {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (isUserRef(value)) return value.id;
  return null;
};

export const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(value);
