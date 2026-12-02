import type { PaymentDestination } from "./payment-settings";

export interface EligibleReceipt {
  id: string;
  receiptNumber: string;
  commodity: string;
  availableQuantity: number;
  unit?: string;
  warehouse?: string;
  grade?: string;
}

export interface EligibleReceiptsParams {
  warehouseId?: string;
  commodityId?: string;
}

export interface WithdrawalPrefillReceiptDetails {
  receiptNumber: string;
  commodity: string;
  /** Unit the receipt was issued in (e.g. "METRIC_TON", "BAG"). Drives the
   *  "(MT)" / "(BAG)" suffix on the quantity inputs. */
  unit?: string | null;
  dateOfDeposit?: string;
  expiryDate?: string;
  grade?: string;
  warehouseLocation?: string;
}

export interface WithdrawalPrefill {
  maxQuantity: number;
  /** Equal to `policy.rate` when a policy resolves, `0` when none does.
   *  Kept on the response root for backward compatibility with surfaces
   *  that read it directly — the canonical source is now `policy.rate`. */
  storageFeePerUnit: number;
  receiptDetails: WithdrawalPrefillReceiptDetails;
  /** Resolved storage-fee policy (warehouse+commodity → warehouse →
   *  commodity → tenant-default fallback chain). `null` when no policy
   *  matches — the UI should explain that fees will be applied at
   *  withdrawal time once a policy is configured. */
  policy?: WithdrawalFeePolicy | null;
}

export interface CalculateWithdrawalPayload {
  receiptId: string;
  quantity: number;
  /**
   * `YYYY-MM-DD`, today or later. The fee covers storage through this day,
   * so send it for a quote that matches what the withdrawal will charge;
   * without it the quote covers storage to now (`breakdown.period`).
   */
  plannedDate?: string;
}

/**
 * Period the storage fee was computed over — typically depositDate to the
 * planned withdrawal / quote time.
 */
export interface WithdrawalFeePeriod {
  depositDate?: string | null;
  throughDate?: string | null;
}

/**
 * Rich breakdown shipped by `/withdrawals/calculate`. Each numeric field is
 * a component of the quote; the `policy` and `period` blocks give the UI
 * enough context to render fee provenance without a second fetch.
 */
export interface CalculateWithdrawalBreakdown {
  quantity?: number;
  unit?: string | null;
  storageFee?: number;
  handlingFee?: number;
  /** `policy.rate` echoed for convenience (was the legacy column / 15). */
  feePerUnit?: number;
  policy?: WithdrawalFeePolicy | null;
  period?: WithdrawalFeePeriod;
}

/**
 * Older surfaces may still mock the legacy shapes (flat number record or
 * label/amount array). Keep them in the union so a stray fixture doesn't
 * break the typing — the new flow always sees the structured form.
 */
export type FeeBreakdown =
  | CalculateWithdrawalBreakdown
  | Record<string, number>
  | { label: string; amount: number }[];

export interface CalculateWithdrawalResponse {
  totalFee: number;
  breakdown: CalculateWithdrawalBreakdown;
}

export interface CreateWithdrawalPayload {
  receiptId: string;
  quantity: number;
  reason: string;
  plannedDate: string;
  /** Required when the user (or target client) has 2FA on. Client-self
   *  flow passes the client's PIN; WM on-behalf flow omits it (WM doesn't
   *  have the PIN). */
  pin?: string;
  /** Required when the user (or target client) has 2FA on. Always the
   *  freshly delivered OTP — read off the email/SMS the client received. */
  otp?: string;
}

/**
 * Storage fee policy that drove the withdrawal's storage fee calculation.
 * Mirrors the same shape exposed under admin receipts; redefined here to
 * keep the modules decoupled.
 */
export interface WithdrawalFeePolicy {
  id?: string;
  feeType?: string;
  rate?: number;
  billingFrequency?: string;
  gracePeriodDays?: number;
  latePenaltyPct?: number;
  currency?: string;
  scope?: string;
}

/** A computed fee snapshot — request time, dispatch time, or projected. */
export interface WithdrawalFeeSnapshot {
  storageFee: number;
  handlingFee?: number;
  totalFee: number;
  /** ISO timestamp the fees were billed at — null until dispatch happens. */
  billedAt?: string | null;
  /** ISO timestamp the snapshot was computed at (for projected/preview). */
  computedAt?: string | null;
}

/**
 * GET /withdrawals/:id/fee-quote — what dispatching right now would charge.
 *
 * The fee is locked when payment is confirmed and covers storage through
 * the planned day (`feeLockedThrough`). Dispatching later adds a late fee:
 * the extra storage on the quoted terms plus the policy's late penalty.
 * `delta` is that late fee; `projectedAtNow.totalFee` is the fee plus it.
 */
export interface WithdrawalFeeQuoteResponse {
  currentlyOnRow: WithdrawalFeeSnapshot & { paidAmount?: number | null };
  projectedAtNow: WithdrawalFeeSnapshot & { lateFee?: number | null };
  /** The late fee if dispatched now (0 while within the paid period). */
  delta: number;
  feeLockedThrough?: string | null;
  /** The terms the client was quoted. */
  policy: WithdrawalFeePolicy | null;
}

/** Fees on the row at dispatch. `totalFee` is what was paid; a late fee,
 *  if any, is owed on top and collected by the warehouse. */
export interface WithdrawalFinalFees extends WithdrawalFeeSnapshot {
  paidAmount?: number | null;
  lateFee?: number | null;
  feeLockedThrough?: string | null;
  policy?: WithdrawalFeePolicy | null;
}

/** Where the client pays (the warehouse's account, else the
 *  organisation's). Null when the organisation hasn't set one. */
export type WithdrawalPaymentDestination = PaymentDestination;

/** A person on a withdrawal, as `{ id, name }` (AUD-01). */
export interface WithdrawalActor {
  id: string;
  name: string;
}

/** Who did what; null where no one did, or before this was kept. */
export interface WithdrawalActors {
  createdBy?: WithdrawalActor | null;
  paymentConfirmedBy?: WithdrawalActor | null;
  approvedBy?: WithdrawalActor | null;
  rejectedBy?: WithdrawalActor | null;
  dispatchedBy?: WithdrawalActor | null;
}

export interface WithdrawalRecord {
  id: string;
  reference?: string;
  status: string;
  quantity: number;
  /** Storage fee, set when the withdrawal is filed; it covers storage
   *  through the planned day and no longer changes at dispatch. */
  storageFee?: number;
  handlingFee?: number;
  totalFee?: number;
  /** The create response calls the total `fee`. */
  fee?: number;
  currency?: string;
  /** Non-null once dispatch has billed the row — drives "Estimated" vs "Billed" labelling. */
  feesBilledAt?: string | null;
  reason?: string | null;
  plannedDate?: string | null;
  /** Create: the end of the planned day, which the fee covers storage to. */
  feeThrough?: string | null;
  /** Create and detail: where the client pays. */
  paymentDestination?: WithdrawalPaymentDestination | null;
  /* The payment record (set when payment is confirmed). */
  paidAmount?: number | null;
  paidAt?: string | null;
  /** The fee covers storage to here; dispatching later adds a late fee. */
  feeLockedThrough?: string | null;
  /** Set at dispatch when the goods left after `feeLockedThrough`. */
  lateFee?: number | null;
  rejectionReason?: string | null;
  approvedAt?: string | null;
  dispatchedAt?: string | null;
  actors?: WithdrawalActors;
}

export type CreateWithdrawalResponse = WithdrawalRecord;
export type ConfirmPaymentResponse = WithdrawalRecord;

/** Dispatch response — the withdrawal plus its `finalFees`. */
export interface DispatchWithdrawalResponse extends WithdrawalRecord {
  withdrawal?: WithdrawalRecord;
  finalFees?: WithdrawalFinalFees;
}

/** GET /withdrawals/:id — the record with its receipt and client. */
export interface WithdrawalDetail extends WithdrawalRecord {
  receipt?: {
    id: string;
    receiptNumber: string;
    commodity: string;
    warehouse: string;
  };
  client?: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
  };
  createdAt?: string;
  updatedAt?: string;
}

/**
 * POST /withdrawals/:id/cancel — before payment is confirmed. The owning
 * client, a tenant admin, or a manager assigned to the receipt's warehouse.
 * Closes it as REJECTED with the reason; the receipt is unchanged.
 */
export interface CancelWithdrawalPayload {
  reason?: string;
}

/**
 * Optional reason on TA reject (500 characters at most). It's stored,
 * audited with the admin who rejected, and sent to the client.
 */
export interface RejectWithdrawalPayload {
  reason?: string;
}

/**
 * PATCH /withdrawals/:id
 *
 * Editable fields are deliberately narrow: changing `quantity` would mean
 * releasing the held child receipt and re-holding a different one, which
 * is a separate flow (reject + refile). `editReason` is the ActivityLog
 * justification.
 *
 * State rules differ by role:
 *  - non-admin (owning client / WM at the held warehouse): PENDING_PAYMENT only
 *  - admin: PENDING_PAYMENT / PAID_PENDING_APPROVAL / APPROVED
 *  - both rejected on COMPLETED / REJECTED (terminal)
 */
export interface EditWithdrawalPayload {
  reason?: string;
  plannedDate?: string;
  editReason?: string;
}

export interface EditWithdrawalResponse {
  id: string;
  reference?: string;
  status: string;
  changedFields?: string[];
  message?: string;
}
