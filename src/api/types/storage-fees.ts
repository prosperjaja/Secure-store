/**
 * Tenant-admin storage-fee policy types.
 * Mirrors /store/v1/admin/storage-fees endpoints.
 */

/**
 * Backend `FeeType` enum (prisma/schema.prisma). The dropdown MUST send one
 * of these four exact strings — anything else 500s on the enum cast before
 * `calculateFee` runs. `PER_BAG_PER_WEEK` requires the commodity to have
 * `standardBagWeightKg` set.
 */
export type StorageFeeType =
  | "PER_MT_PER_MONTH"
  | "PER_MT_PER_DAY"
  | "PER_BAG_PER_WEEK"
  | "FLAT_RATE";

export type BillingFrequency =
  | "DAILY"
  | "WEEKLY"
  | "MONTHLY"
  | "QUARTERLY"
  | "ANNUALLY";

export type Currency = "NGN" | "USD" | "EUR" | "GBP";

export interface StorageFeePolicy {
  id: string;
  feeType: StorageFeeType;
  warehouseId?: string | null;
  warehouseName?: string | null;
  commodityId?: string | null;
  commodityName?: string | null;
  rate: number;
  billingFrequency: BillingFrequency;
  gracePeriodDays?: number | null;
  latePenaltyPct?: number | null;
  currency: Currency;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface StorageFeeListParams {
  warehouseId?: string;
  commodityId?: string;
  isActive?: boolean | "true" | "false";
}

export interface CreateStorageFeePolicyPayload {
  feeType: StorageFeeType;
  warehouseId?: string;
  commodityId?: string;
  rate: number;
  billingFrequency: BillingFrequency;
  gracePeriodDays?: number;
  latePenaltyPct?: number;
  currency: Currency;
}

/**
 * On edit, `null` resets a field: warehouse or commodity back to "all",
 * grace period or late penalty back to none (0). A missing key leaves the
 * field as it is.
 */
export type UpdateStorageFeePolicyPayload = Partial<
  Omit<
    CreateStorageFeePolicyPayload,
    "warehouseId" | "commodityId" | "gracePeriodDays" | "latePenaltyPct"
  >
> & {
  warehouseId?: string | null;
  commodityId?: string | null;
  gracePeriodDays?: number | null;
  latePenaltyPct?: number | null;
};

/** Limits from the BE storage-fee DTOs. */
export const FEE_POLICY_LIMITS = {
  maxRate: 1_000_000_000,
  maxGracePeriodDays: 3650,
  maxLatePenaltyPct: 100,
} as const;

export const STORAGE_FEE_TYPE_LABELS: Record<StorageFeeType, string> = {
  PER_MT_PER_MONTH: "Per metric ton, per month",
  PER_MT_PER_DAY: "Per metric ton, per day",
  PER_BAG_PER_WEEK: "Per bag, per week (requires bag weight on commodity)",
  FLAT_RATE: "Flat rate (one-off)",
};

/** Short form for inline / table rendering — e.g. "₦250 per MT / month". */
export const STORAGE_FEE_TYPE_SHORT_LABELS: Record<StorageFeeType, string> = {
  PER_MT_PER_MONTH: "per MT / month",
  PER_MT_PER_DAY: "per MT / day",
  PER_BAG_PER_WEEK: "per bag / week",
  FLAT_RATE: "flat (one-off)",
};

export const BILLING_FREQUENCY_LABELS: Record<BillingFrequency, string> = {
  DAILY: "Daily",
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  QUARTERLY: "Quarterly",
  ANNUALLY: "Annually",
};

export const CURRENCY_LABELS: Record<Currency, string> = {
  NGN: "Nigerian Naira (₦)",
  USD: "US Dollar ($)",
  EUR: "Euro (€)",
  GBP: "British Pound (£)",
};

export const CURRENCY_SYMBOLS: Record<Currency, string> = {
  NGN: "₦",
  USD: "$",
  EUR: "€",
  GBP: "£",
};
