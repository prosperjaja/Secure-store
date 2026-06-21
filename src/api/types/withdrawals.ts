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
 * GET /withdrawals/:id/fee-quote — live preview before dispatch.
 *
 * `currentlyOnRow` is the provisional fee stored at request time;
 * `projectedAtNow` is what would be billed if dispatch fired right now.
 * `delta` is the difference (accrued storage between request and now).
 */
export interface WithdrawalFeeQuoteResponse {
  currentlyOnRow: WithdrawalFeeSnapshot;
  projectedAtNow: WithdrawalFeeSnapshot;
  delta: number;
  policy: WithdrawalFeePolicy;
}

/** Final fees persisted on the row at dispatch time. */
export interface WithdrawalFinalFees extends WithdrawalFeeSnapshot {
  policy?: WithdrawalFeePolicy;
}

export interface WithdrawalRecord {
  id: string;
  status: string;
  quantity: number;
  /** Provisional / final storage fee component (set at request, recomputed at dispatch). */
  storageFee?: number;
  handlingFee?: number;
  totalFee?: number;
  currency?: string;
  /** Non-null once dispatch has billed the row — drives "Estimated" vs "Billed" labelling. */
  feesBilledAt?: string | null;
  reason?: string | null;
  plannedDate?: string | null;
}

export type CreateWithdrawalResponse = WithdrawalRecord;
export type ConfirmPaymentResponse = WithdrawalRecord;

/**
 * Confirm-payment is gated for the WM on-behalf flow (the client must
 * approve via OTP — the WM collected payment at the desk, not the client
 * directly). Fields are optional on the type because client-self flow
 * doesn't carry them.
 */
export interface ConfirmPaymentPayload {
  pin?: string;
  otp?: string;
}

/** Dispatch response — includes the recomputed `finalFees` block. */
export interface DispatchWithdrawalResponse extends WithdrawalRecord {
  finalFees?: WithdrawalFinalFees;
}

export type WithdrawalDetail = WithdrawalRecord;

/**
 * Optional reason on TA reject. Backend logs whatever is supplied to the
 * notification trail so the client sees a clear explanation.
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
