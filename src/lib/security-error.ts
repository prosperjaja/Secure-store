import { AxiosError } from "axios";

import { SEC_ERR, SecurityErrorBody } from "../api/types/security";
import { notifyError } from "./notifications";

const SECURITY_CODES = new Set<string>(Object.values(SEC_ERR));

/** True for the PIN/OTP/password codes the transaction gate knows how to show. */
export const isSecurityCode = (code: unknown): code is string =>
  typeof code === "string" && SECURITY_CODES.has(code);

/**
 * Pull a SEC_ERR `code` (and optional `attemptsRemaining`) off an axios
 * error so security callers can branch deterministically without parsing
 * `message` strings.
 *
 * Only PIN/OTP/password codes count (FE-2). The backend now puts a `code`
 * on most errors (ALREADY_EXISTS, RECEIPT_NOT_PLEDGEABLE,
 * PENDING_WITHDRAWAL_EXISTS…); treating those as security errors routed
 * them to the 2FA gate, which renders nothing when 2FA is off — so the user
 * saw no error at all. Anything else returns null and goes to the flow's
 * own handler or a toast.
 */
export const extractSecurityError = (
  error: unknown
): SecurityErrorBody | null => {
  if (!(error instanceof AxiosError)) return null;
  const data = error.response?.data as
    | (SecurityErrorBody & {
        error?: SecurityErrorBody | string;
      })
    | undefined;
  if (!data) return null;

  if (isSecurityCode(data.code)) {
    return {
      code: data.code,
      message: data.message,
      attemptsRemaining:
        typeof data.attemptsRemaining === "number"
          ? data.attemptsRemaining
          : undefined,
      retryAfterSeconds:
        typeof data.retryAfterSeconds === "number"
          ? data.retryAfterSeconds
          : undefined,
    };
  }

  // Some legacy surfaces nest the code under `error`.
  if (
    typeof data.error === "object" &&
    data.error &&
    isSecurityCode(data.error.code)
  ) {
    return {
      code: data.error.code,
      message: data.error.message ?? data.message,
      attemptsRemaining: data.error.attemptsRemaining,
    };
  }

  return null;
};

/**
 * Route a failed PIN/OTP-gated submit. A security code goes to the inline
 * gate when the gate is on screen; anything else, and a security code the
 * hidden gate couldn't show (2FA off on this side), becomes one toast.
 */
export const routeGatedError = (
  error: unknown,
  opts: {
    /** Whether the PIN/OTP gate is rendered (i.e. 2FA is on). */
    gateVisible: boolean;
    onSecurityError: (sec: SecurityErrorBody) => void;
    /** Toast title for everything else. */
    title: string;
  }
) => {
  const sec = extractSecurityError(error);
  if (sec && opts.gateVisible) {
    opts.onSecurityError(sec);
    return;
  }
  notifyError(error, opts.title);
};
