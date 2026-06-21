import { AxiosError } from "axios";

/**
 * Stable error codes the withdrawal endpoints emit at the top level of the
 * response body. Match what the BE's global exception filter passes
 * through (alongside `code`, `existing`, `available`, `unit`, …). Branch on
 * these instead of message-string parsing — the strings are user-facing
 * copy and can change without notice.
 */
export const WITHDRAWAL_ERR = {
  /**
   * A withdrawal for this receipt is already at PENDING_PAYMENT. The
   * response carries an `existing` block with `{ id, reference, quantity,
   * fee, plannedDate, createdAt }` so the FE can offer Resume / Cancel &
   * start over without a second round-trip.
   */
  PENDING_WITHDRAWAL_EXISTS: "PENDING_WITHDRAWAL_EXISTS",
  /**
   * Receipt's `availableForWithdrawal` is below the requested quantity —
   * usually because another caller (different client / different request)
   * has a live reservation. The response carries `available` + `unit`.
   * This is the loser-of-the-race case; the user should refile against
   * the new balance.
   */
  INSUFFICIENT_AVAILABLE_QUANTITY: "INSUFFICIENT_AVAILABLE_QUANTITY",
} as const;

export type WithdrawalErrCode =
  (typeof WITHDRAWAL_ERR)[keyof typeof WITHDRAWAL_ERR];

/** Shape of the BE's `existing` block on PENDING_WITHDRAWAL_EXISTS. */
export interface PendingWithdrawalExisting {
  id: string;
  reference?: string | null;
  quantity?: number | null;
  fee?: number | null;
  plannedDate?: string | null;
  createdAt?: string | null;
}

export interface WithdrawalErrorBody {
  code?: WithdrawalErrCode | string;
  message?: string;
  /** Present on PENDING_WITHDRAWAL_EXISTS. */
  existing?: PendingWithdrawalExisting;
  /** Present on INSUFFICIENT_AVAILABLE_QUANTITY. */
  available?: number;
  unit?: string;
}

/**
 * Pull the BE's domain-specific error shape off an axios error. Returns
 * `null` for non-axios errors or responses without a recognised `code`.
 * Tolerates both top-level `{ code, message, existing, … }` (the global
 * exception filter's pass-through) and nested `{ error: { code, … } }`
 * (legacy surfaces).
 */
export const extractWithdrawalError = (
  error: unknown
): WithdrawalErrorBody | null => {
  if (!(error instanceof AxiosError)) return null;
  const data = error.response?.data as
    | (WithdrawalErrorBody & {
        error?: WithdrawalErrorBody | string;
      })
    | undefined;
  if (!data) return null;

  if (typeof data.code === "string") {
    return {
      code: data.code,
      message: data.message,
      existing: data.existing,
      available: data.available,
      unit: data.unit,
    };
  }

  if (typeof data.error === "object" && data.error && data.error.code) {
    return {
      code: data.error.code,
      message: data.error.message ?? data.message,
      existing: data.error.existing,
      available: data.error.available,
      unit: data.error.unit,
    };
  }

  return null;
};
