import { CURRENCY_SYMBOLS } from "./storage-fees";

/**
 * Withdrawal payment settings (secure-store-BE FEAT-02, handoff 2D §2):
 * where clients pay withdrawal fees, and the handling fee each withdrawal
 * adds. Tenant admins only.
 *
 *   GET    /admin/payment-settings
 *   PUT    /admin/payment-settings                          { handlingFee?, destination? }
 *   PUT    /admin/payment-settings/warehouses/:warehouseId  a destination
 *   DELETE /admin/payment-settings/warehouses/:warehouseId
 *
 * Every write returns the full settings. Every change is audited, and the
 * organisation's admins get a PAYMENT_ACCOUNT_CHANGED notification.
 */

/**
 * A bank account clients pay withdrawal fees into, as the API returns it:
 * on GET /admin/payment-settings, and as `paymentDestination` on
 * withdrawals (`POST /withdrawals`, `GET /withdrawals/:id`), where it is
 * null when no account is set.
 */
export interface PaymentDestination {
  bankName: string;
  /** A 10-digit NUBAN, digits only. */
  accountNumber: string;
  accountName: string;
  /** Shown with the account, e.g. "Use your withdrawal reference". Null
   *  when none were given. */
  instructions: string | null;
}

/** A destination as sent to the API. Leave `instructions` out for none. */
export interface PaymentDestinationInput {
  bankName: string;
  /** Exactly 10 digits, no spaces. */
  accountNumber: string;
  accountName: string;
  instructions?: string;
}

/** One warehouse in GET /admin/payment-settings. */
export interface WarehousePaymentAccount {
  id: string;
  name: string;
  code: string | null;
  /** The warehouse's own account; null when it uses the organisation's. */
  destination: PaymentDestination | null;
  /** What its clients see: its own account, else the organisation's, else
   *  null (they see only the amount and the reference). */
  effective: PaymentDestination | null;
}

/** GET /admin/payment-settings (and the response of every write). */
export interface PaymentSettings {
  /** Decimal string, e.g. "10000.00". Added to each new withdrawal. */
  handlingFee: string;
  /** "NGN". */
  currency: string;
  /** The organisation's account; null when none is set. */
  destination: PaymentDestination | null;
  /** Every warehouse in the organisation, by name. */
  warehouses: WarehousePaymentAccount[];
}

/**
 * PUT /admin/payment-settings. Leave a field out to keep it;
 * `destination: null` removes the organisation's account.
 */
export interface UpdatePaymentSettingsPayload {
  /** A number here, though the GET returns a decimal string. */
  handlingFee?: number;
  destination?: PaymentDestinationInput | null;
}

/** The backend's limits (PaymentDestinationDto, UpdatePaymentSettingsDto). */
export const PAYMENT_LIMITS = {
  accountNumberDigits: 10,
  maxBankName: 100,
  maxAccountName: 100,
  /** The API takes 500 characters; a short line reads better on the
   *  client's payment screen. */
  maxInstructions: 200,
  maxHandlingFee: 1_000_000_000,
  /** What the backend charges until an admin changes it. */
  defaultHandlingFee: 10_000,
} as const;

/** "0123456789" → "012 345 6789", for reading. Anything else is returned
 *  unchanged. */
export const groupAccountNumber = (accountNumber: string): string =>
  /^\d{10}$/.test(accountNumber)
    ? `${accountNumber.slice(0, 3)} ${accountNumber.slice(3, 6)} ${accountNumber.slice(6)}`
    : accountNumber;

/** "10000.00" → "₦10,000"; keeps kobo when there are any ("₦12,500.50"). */
export const formatPaymentAmount = (
  amount: string | number,
  currency = "NGN"
): string => {
  // Number("") is 0: a missing amount must not read as free.
  if (typeof amount === "string" && amount.trim() === "") return "—";
  const n = typeof amount === "number" ? amount : Number(amount);
  if (!Number.isFinite(n)) return "—";
  const body = n.toLocaleString("en-NG", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  const symbol = (CURRENCY_SYMBOLS as Record<string, string | undefined>)[
    currency.toUpperCase()
  ];
  return symbol ? `${symbol}${body}` : `${currency} ${body}`;
};

/** "Zenith Bank 012 345 6789", for one-line mentions in copy. */
export const describeAccount = (d: {
  bankName: string;
  accountNumber: string;
}): string => `${d.bankName} ${groupAccountNumber(d.accountNumber)}`;
