/**
 * Transaction-PIN + 2FA security layer.
 *
 * Three runtime states drive every gated surface:
 *  - 2FA OFF                 → no PIN/OTP required, today's behaviour
 *  - 2FA ON, client-self     → PIN (client's) + OTP (delivered to client)
 *  - 2FA ON, WM on-behalf    → OTP only (delivered to the *client*, not the WM);
 *                              no PIN because the WM doesn't have it
 *
 * OTPs are scoped per `(user, purpose)` — a WITHDRAWAL OTP can't be replayed
 * against a LOAN. Each code has a 10-minute TTL and burns after 5 wrong
 * attempts.
 */

export type TransactionOtpPurpose =
  | "WITHDRAWAL"
  | "LOAN"
  | "TRADE"
  | "DISABLE_2FA"
  | "CHANGE_PASSWORD";

/** POST /me/transactions/request-otp + WM mirror. */
export interface RequestOtpPayload {
  purpose: TransactionOtpPurpose;
  /**
   * The receipt the action is on; the code then works for it only, and
   * only once. Required on the manager's request for a client (the
   * depositor's code), optional on the client's own.
   */
  resourceId?: string;
  /**
   * On a manager's request for a client, the terms the code approves; the
   * email names them and the code works for them only (AZ-08). WITHDRAWAL:
   * the quantity, at most 3 decimals. TRADE: the price per unit, at most 2.
   * Send them as numbers, the same as the create will.
   */
  quantity?: number;
  pricePerUnit?: number;
  /** LOAN: the amount. The FE makes no on-behalf loans. */
  amount?: number;
}

export interface RequestOtpResponse {
  success: boolean;
  message: string;
  /**
   * Live OTP TTL in seconds. `0` means there's no live code (target user has
   * 2FA off, or the response is the generic "won't leak" shape). FE branches
   * on `> 0` to decide whether to start a countdown.
   */
  expiresInSeconds: number;
  /** Masked channel (e.g. "m***@securestore.com"). `null` when no code shipped. */
  deliveredTo: string | null;
  /** "email" | "sms" | etc. `null` when no code shipped. */
  channel: string | null;
  /** A depositor's masked mobile when the code was also texted (D-19),
   *  e.g. "+234803***4567"; null when no text went. */
  smsTo?: string | null;
}

/* ───── PIN management ───── */

export interface SetTransactionPinPayload {
  password: string;
  pin: string;
}

export interface RotateTransactionPinPayload {
  password: string;
  currentPin: string;
  newPin: string;
}

export interface ClearTransactionPinPayload {
  password: string;
}

/* ───── 2FA enable / disable ───── */

export interface Enable2FAPayload {
  password: string;
}

export interface Enable2FAResponse {
  success: boolean;
  message: string;
  twoFactorEnabled: true;
  twoFactorEnabledAt: string;
}

export interface Disable2FAPayload {
  password: string;
  otp: string;
}

export interface Disable2FAResponse {
  success: boolean;
  message: string;
  twoFactorEnabled: false;
}

/**
 * Stable error-code taxonomy mirrored from the backend's SEC_ERR block. These
 * string values are part of the contract — only this constant should be
 * read from when branching on errors, never the message strings.
 */
export const SEC_ERR = {
  // PIN lifecycle
  PIN_FORMAT_INVALID: "PIN_FORMAT_INVALID",
  PIN_NOT_SET: "PIN_NOT_SET",
  PIN_ALREADY_SET: "PIN_ALREADY_SET",
  /** Wrong PIN — carries `attemptsRemaining`. */
  PIN_INCORRECT: "PIN_INCORRECT",
  /** 429 after five wrong PINs: locked for 15 minutes, even for the right
   *  PIN. Carries `retryAfterSeconds`. */
  PIN_LOCKED: "PIN_LOCKED",
  PIN_REUSED: "PIN_REUSED",
  /** DELETE /me/transaction-pin refused while 2FA is on. */
  PIN_LOCKED_BY_2FA: "PIN_LOCKED_BY_2FA",
  /** Missing pin field on a 2FA-gated transaction submit. */
  PIN_REQUIRED: "PIN_REQUIRED",

  // OTP lifecycle
  OTP_FORMAT_INVALID: "OTP_FORMAT_INVALID",
  /** Wrong code — response carries `attemptsRemaining: number`. */
  OTP_INVALID: "OTP_INVALID",
  /** Past 10-min TTL or no live code exists. Resend. */
  OTP_EXPIRED: "OTP_EXPIRED",
  /** 5 wrong attempts hit, code burned. User must request a new one. */
  OTP_EXHAUSTED: "OTP_EXHAUSTED",
  /** Missing otp field on a 2FA-gated transaction submit. */
  OTP_REQUIRED: "OTP_REQUIRED",

  // Password gate (PIN set/change/clear, enable-2FA, disable-2FA)
  PASSWORD_REQUIRED: "PASSWORD_REQUIRED",
  PASSWORD_INCORRECT: "PASSWORD_INCORRECT",
  /** 8+ characters, with an upper-case letter, a lower-case one and a
   *  digit. */
  PASSWORD_TOO_WEAK: "PASSWORD_TOO_WEAK",
  /** 503: a code or link couldn't be sent. Nothing was sent; an earlier
   *  one still works. */
  EMAIL_UNAVAILABLE: "EMAIL_UNAVAILABLE",
} as const;

export type SecErrCode = (typeof SEC_ERR)[keyof typeof SEC_ERR];

/** True iff the user can still try the same OTP (not expired, not burned). */
export const isOtpRetriable = (code: SecErrCode | string | undefined): boolean =>
  code === SEC_ERR.OTP_INVALID || code === SEC_ERR.OTP_FORMAT_INVALID;

/**
 * Backend ships errors as `{ code, message, attemptsRemaining? , … }`. We
 * pluck both fields off the axios error in our error-handling layer so
 * callers can branch on `code` without parsing strings.
 */
export interface SecurityErrorBody {
  code?: SecErrCode | string;
  message?: string;
  attemptsRemaining?: number;
  /** PIN_LOCKED: seconds until the PIN can be tried again. */
  retryAfterSeconds?: number;
}
