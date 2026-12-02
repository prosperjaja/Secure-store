export interface ApiResponse<T> {
  status: true;
  statusCode: number;
  responseCode: string;
  responseMessage: string;
  responseData: T;
}

/**
 * Every error body the API returns (backend global-exception filter, phase 0):
 *   { state: "error", status, code?, field?, message, technicalMessage,
 *     requestId, ...extras }
 * Branch on `code`, never on `message`. `requestId` matches the
 * `X-Request-Id` response header and finds the server log line.
 */
export interface ApiErrorResponse {
  state: "error";
  /** HTTP status code. */
  status: number;
  code?: ApiErrorCode | string;
  /** API field name (camelCase) the error is about, e.g. on ALREADY_EXISTS. */
  field?: string;
  /** Always a string; safe to show. */
  message: string;
  /** Generic in production for server errors. */
  technicalMessage?: string;
  requestId?: string;
  /** Flow-specific extras: attemptsRemaining, existing, available, unit, invalidIds… */
  [extra: string]: unknown;
}

/**
 * Every error `code` the backend returns, mirroring
 * secure-store-BE/docs/api-error-codes.md (a backend test keeps that file
 * complete, and codes only change with a changelog entry there). The PIN,
 * OTP and password codes are `SEC_ERR` in ./security. Branch on these,
 * never on `message`, which is developer text.
 */
export const API_ERR = {
  // Any endpoint (database layer)
  ALREADY_EXISTS: "ALREADY_EXISTS",
  NOT_FOUND: "NOT_FOUND",
  INVALID_REQUEST: "INVALID_REQUEST",
  RELATED_RECORD_CONFLICT: "RELATED_RECORD_CONFLICT",
  CONCURRENT_UPDATE: "CONCURRENT_UPDATE",
  VALUE_TOO_LONG: "VALUE_TOO_LONG",
  /** 429, with `retryAfterSeconds` (also `Retry-After`). Never retried. */
  RATE_LIMITED: "RATE_LIMITED",
  /** 503: the database was too busy. Nothing changed; `retryAfterSeconds`. */
  SERVICE_BUSY: "SERVICE_BUSY",
  /** 400, with `errors: [{ field, messages }]` (nested fields as paths). */
  VALIDATION_FAILED: "VALIDATION_FAILED",
  PAYLOAD_TOO_LARGE: "PAYLOAD_TOO_LARGE",
  UNSUPPORTED_MEDIA_TYPE: "UNSUPPORTED_MEDIA_TYPE",
  INVALID_REQUEST_BODY: "INVALID_REQUEST_BODY",
  NOT_IMPLEMENTED: "NOT_IMPLEMENTED",
  /** `Idempotency-Key` (S-8): the first attempt is still running (409,
   *  `retryAfterSeconds`), the key came with a different body (422), or
   *  it's malformed (400). */
  IDEMPOTENCY_IN_PROGRESS: "IDEMPOTENCY_IN_PROGRESS",
  IDEMPOTENCY_KEY_REUSED: "IDEMPOTENCY_KEY_REUSED",
  IDEMPOTENCY_KEY_INVALID: "IDEMPOTENCY_KEY_INVALID",

  // Sign-in and accounts
  /** 403 at sign-in, or from any route once a disabled account's sessions
   *  end. */
  TENANT_SUSPENDED: "TENANT_SUSPENDED",
  USER_INACTIVE: "USER_INACTIVE",
  ORG_OFFBOARDED: "ORG_OFFBOARDED",
  CANNOT_DISABLE_SELF: "CANNOT_DISABLE_SELF",
  /** 401: the session behind the token ended (signed out, idle, too long). */
  SESSION_EXPIRED: "SESSION_EXPIRED",
  /** No contact email, so the link to set a password can't be sent. */
  CONTACT_EMAIL_REQUIRED: "CONTACT_EMAIL_REQUIRED",
  TERMS_VERSION_MISMATCH: "TERMS_VERSION_MISMATCH",

  // Uploaded documents and photos
  FILE_NOT_ACCEPTED: "FILE_NOT_ACCEPTED",
  FILE_NOT_FOUND: "FILE_NOT_FOUND",
  INVALID_SUBJECT_USER: "INVALID_SUBJECT_USER",

  // Quantities
  QUANTITY_PRECISION: "QUANTITY_PRECISION",
  QUANTITY_INVALID: "QUANTITY_INVALID",

  // Clients and deposits (warehouse manager)
  CLIENT_ALREADY_ATTACHED: "CLIENT_ALREADY_ATTACHED",
  CLIENT_NOT_ATTACHED: "CLIENT_NOT_ATTACHED",
  NIN_ALREADY_IN_USE: "NIN_ALREADY_IN_USE",
  BVN_ALREADY_IN_USE: "BVN_ALREADY_IN_USE",
  RECEIPT_CHANGED: "RECEIPT_CHANGED",
  /** A deposit, or an edit to one, whose measurements fail grading
   *  (`failingParameters`, by name). */
  DEPOSIT_FAILS_GRADING: "DEPOSIT_FAILS_GRADING",
  /** A deposit dated in the future, or too far back (R-04; the backend
   *  is adding it). */
  DEPOSIT_DATE_OUT_OF_RANGE: "DEPOSIT_DATE_OUT_OF_RANGE",

  // Approvals (tenant admin)
  SELF_APPROVAL_NOT_ALLOWED: "SELF_APPROVAL_NOT_ALLOWED",

  // Withdrawals
  PENDING_WITHDRAWAL_EXISTS: "PENDING_WITHDRAWAL_EXISTS",
  /** The receipt isn't active and approved any more (held, closed or
   *  awaiting approval): withdrawing, listing, lending, confirming a
   *  payment. */
  RECEIPT_NOT_ACTIVE: "RECEIPT_NOT_ACTIVE",
  INSUFFICIENT_AVAILABLE_QUANTITY: "INSUFFICIENT_AVAILABLE_QUANTITY",
  WITHDRAWAL_NOT_PENDING_PAYMENT: "WITHDRAWAL_NOT_PENDING_PAYMENT",
  WITHDRAWAL_NOT_AWAITING_APPROVAL: "WITHDRAWAL_NOT_AWAITING_APPROVAL",
  WITHDRAWAL_NOT_REJECTABLE: "WITHDRAWAL_NOT_REJECTABLE",
  WITHDRAWAL_NOT_APPROVED: "WITHDRAWAL_NOT_APPROVED",
  /** No fee policy covers the warehouse and commodity (withdrawals and
   *  deposits). */
  STORAGE_FEE_POLICY_MISSING: "STORAGE_FEE_POLICY_MISSING",
  /** The fee type can't price the commodity's unit, or a bag weight or
   *  density is missing. */
  FEE_POLICY_UNIT_MISMATCH: "FEE_POLICY_UNIT_MISMATCH",

  // Pledges
  RECEIPT_NOT_PLEDGEABLE: "RECEIPT_NOT_PLEDGEABLE",
  INSUFFICIENT_AVAILABLE_VOLUME: "INSUFFICIENT_AVAILABLE_VOLUME",
  FINANCIER_NOT_ONBOARDED: "FINANCIER_NOT_ONBOARDED",
  PLEDGE_NOT_PENDING: "PLEDGE_NOT_PENDING",
  PLEDGE_EXPIRED: "PLEDGE_EXPIRED",
  PLEDGE_INTERNAL_STATE_ERROR: "PLEDGE_INTERNAL_STATE_ERROR",
  NO_PRICE_ON_FILE: "NO_PRICE_ON_FILE",

  // Release requests and liens
  DUPLICATE_LIEN_LINES: "DUPLICATE_LIEN_LINES",
  LIEN_NOT_FOUND: "LIEN_NOT_FOUND",
  LIEN_FINANCIER_MISMATCH: "LIEN_FINANCIER_MISMATCH",
  LIEN_NOT_ACTIVE: "LIEN_NOT_ACTIVE",
  QUANTITY_EXCEEDS_LIEN: "QUANTITY_EXCEEDS_LIEN",
  RELEASE_ALREADY_PENDING: "RELEASE_ALREADY_PENDING",
  RELEASE_REQUEST_NOT_PENDING: "RELEASE_REQUEST_NOT_PENDING",
  LIEN_ALREADY_RELEASED: "LIEN_ALREADY_RELEASED",

  // Banks and warehouse links
  FINANCIER_ORG_SUSPENDED: "FINANCIER_ORG_SUSPENDED",
  FINANCIER_ORG_NAME_TAKEN: "FINANCIER_ORG_NAME_TAKEN",
  WAREHOUSE_LINK_ALREADY_PENDING: "WAREHOUSE_LINK_ALREADY_PENDING",
  WAREHOUSE_LINK_ALREADY_ACTIVE: "WAREHOUSE_LINK_ALREADY_ACTIVE",
  LINK_NOT_PENDING: "LINK_NOT_PENDING",
  LINK_NOT_ACTIVE: "LINK_NOT_ACTIVE",
  ACTIVE_LIENS_EXIST: "ACTIVE_LIENS_EXIST",

  // Trades and loans
  TRADE_NOT_LISTED: "TRADE_NOT_LISTED",
  LOAN_STATE_CHANGED: "LOAN_STATE_CHANGED",

  // Warehouses, managers and grading
  INVALID_MANAGER_IDS: "INVALID_MANAGER_IDS",
  COMMODITY_UNIT_LOCKED: "COMMODITY_UNIT_LOCKED",
  COMMODITY_GRADES_LOCKED: "COMMODITY_GRADES_LOCKED",
  /** A reference price must be per the commodity's own unit
   *  (`expectedUnit`). */
  PRICE_UNIT_MISMATCH: "PRICE_UNIT_MISMATCH",
  /** A reference price can't start before now. */
  PRICE_DATE_IN_PAST: "PRICE_DATE_IN_PAST",
  /** Only a scheduled price can be cancelled. */
  PRICE_ALREADY_EFFECTIVE: "PRICE_ALREADY_EFFECTIVE",

  // Organisations (global admin)
  TENANT_NAME_TAKEN: "TENANT_NAME_TAKEN",
  TENANT_SLUG_TAKEN: "TENANT_SLUG_TAKEN",
  INTERNAL_TENANT_CANNOT_BE_SUSPENDED: "INTERNAL_TENANT_CANNOT_BE_SUSPENDED",
} as const;
export type ApiErrorCode = (typeof API_ERR)[keyof typeof API_ERR];

/** The backend caps list pages at 100 rows (larger `limit`s are clamped),
 *  so pickers that load "everything" ask for this. */
export const MAX_PAGE_SIZE = 100;

/** Rows per page on the paged lists. */
export const LIST_PAGE_SIZE = 20;

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type Unit = "KG" | "MT" | "L";

export type WarehouseReceiptStatus =
  | "ACTIVE"
  | "PLEDGED"
  | "LIEN"
  | "WITHDRAWN"
  | "PARTIALLY_WITHDRAWN"
  | "TRADED"
  | "CANCELLED"
  | "EXPIRED";

export type TransactionType =
  | "DEPOSIT"
  | "WITHDRAWAL"
  | "LOAN"
  | "TRADE"
  | "FEE_PAYMENT"
  | "LIEN_PLACED"
  | "LIEN_RELEASED";

export type TransactionStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "COMPLETED"
  | "CANCELLED";

export type WithdrawalStatus =
  | "DRAFT"
  | "PENDING_PAYMENT"
  | "PAID_PENDING_APPROVAL"
  | "APPROVED"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";

export type LoanStatus =
  | "DRAFT"
  | "PENDING"
  | "APPROVED"
  | "DISBURSED"
  | "ACTIVE"
  | "REPAID"
  | "DEFAULTED"
  | "CANCELLED";

export type ReceiptType = "DEPOSIT" | "WITHDRAWAL" | "LOAN" | "TRADE" | "FEE";
