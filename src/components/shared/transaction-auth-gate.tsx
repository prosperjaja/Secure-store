"use client";

import { useEffect, useMemo, useState } from "react";
import { PinInput } from "@mantine/core";
import { ShieldTick, Sms, Warning2 } from "iconsax-reactjs";

import {
  RequestOtpPayload,
  RequestOtpResponse,
  SEC_ERR,
  SecurityErrorBody,
  TransactionOtpPurpose,
} from "../../api/types/security";
import { ErrorBody, messageForCode } from "../../lib/error-copy";
import {
  useRequestClientOtp,
  useRequestOtp,
} from "../../hooks/security/use-security";
import { gray, semantic } from "../ui/tokens";

const pinStyles = {
  input: {
    width: "34px",
    height: "36px",
    fontSize: "15px",
    fontWeight: 600,
    color: gray[900],
    border: `1px solid ${gray[300]}`,
    borderRadius: "8px",
    boxShadow: "var(--shadow-xs)",
    transition: "border-color 120ms ease, box-shadow 120ms ease",
  },
};

export type TransactionAuthValue = {
  pin: string;
  otp: string;
};

export type TransactionAuthMode = "client-self" | "wm-on-behalf";

/**
 * What the depositor's code approves when a manager acts for them: the
 * quantity of a withdrawal or the price of a listing. The email names them
 * and the code works for those terms only, so they go with the request.
 */
export type TransactionTerms = {
  quantity?: number;
  pricePerUnit?: number;
  /** How the terms read, e.g. "2 MT" or "₦450,000 per MT". */
  label: string;
};

/** The same terms, as the backend compares them. */
const termsKey = (terms?: TransactionTerms | null) =>
  terms
    ? [
        terms.quantity !== undefined ? `q=${Number(terms.quantity)}` : "",
        terms.pricePerUnit !== undefined
          ? `p=${Number(terms.pricePerUnit).toFixed(2)}`
          : "",
      ].join("|")
    : "";

/** Which term the depositor's code approves, per purpose. */
const TERMS_FIELD: Partial<
  Record<TransactionOtpPurpose, "quantity" | "pricePerUnit">
> = {
  WITHDRAWAL: "quantity",
  TRADE: "pricePerUnit",
};

const TERMS_NOUN: Partial<Record<TransactionOtpPurpose, string>> = {
  WITHDRAWAL: "quantity",
  TRADE: "price",
};

type SentCode = {
  info: RequestOtpResponse;
  expiresAt: number;
  terms: string;
  label: string | null;
};

/**
 * The last code requested per client, purpose and receipt. The wizard's
 * review step unmounts on Back, so without this a manager who changed the
 * quantity after sending a code wouldn't know the code no longer works.
 */
const sentCodes = new Map<string, SentCode>();

const scopeOf = (
  mode: TransactionAuthMode,
  purpose: TransactionOtpPurpose,
  clientId?: string,
  resourceId?: string | null,
) => [mode, clientId ?? "self", purpose, resourceId ?? ""].join("|");

/** Forget a code once the action it approved went through: it's spent. */
export const forgetSentCode = (
  mode: TransactionAuthMode,
  purpose: TransactionOtpPurpose,
  clientId?: string,
  resourceId?: string | null,
) => {
  sentCodes.delete(scopeOf(mode, purpose, clientId, resourceId));
};

/**
 * After a refused submit, blank only what must be typed again: a wrong or
 * locked PIN, and a code that's wrong, expired or used up. Any other
 * refusal (not enough quantity, a pending withdrawal…) leaves the code
 * usable, so the user can fix the request and submit again (batch 2B §6).
 */
export const clearStaleAuth = (
  value: TransactionAuthValue,
  code?: string | null
): TransactionAuthValue => ({
  pin:
    code === SEC_ERR.PIN_INCORRECT || code === SEC_ERR.PIN_LOCKED
      ? ""
      : value.pin,
  otp:
    code === SEC_ERR.OTP_INVALID ||
    code === SEC_ERR.OTP_EXPIRED ||
    code === SEC_ERR.OTP_EXHAUSTED
      ? ""
      : value.otp,
});

interface Props {
  /** Renders nothing when false — the txn doesn't need any gating. */
  enabled: boolean;
  mode: TransactionAuthMode;
  purpose: TransactionOtpPurpose;
  /** Required for WM mode — the target client whose channel receives the OTP. */
  onBehalfClientId?: string;
  /**
   * The receipt the action is on. The code is requested for it and then
   * works for that receipt only, once. Required in WM mode.
   */
  resourceId?: string | null;
  /**
   * WM mode: the quantity (withdrawal) or price per unit (listing) the
   * client's code approves. Required there; the create must send the same.
   */
  terms?: TransactionTerms | null;
  value: TransactionAuthValue;
  onChange: (next: TransactionAuthValue) => void;
  /** Server-side error from the most recent submit. Parsed into inline copy. */
  serverError?: SecurityErrorBody | null;
}

/**
 * Per-transaction gating UI. Two modes:
 *
 *  - **client-self**: PIN (the client's) + OTP (delivered to the client).
 *  - **wm-on-behalf**: OTP only — sent to the *client*, read back to the
 *    WM at the desk. The WM never has the client's PIN.
 *
 * The gate owns its own OTP request mutation + countdown; the parent owns
 * the pin/otp values (so it can include them in the create payload) and
 * passes back any `serverError` from the failed submit so we can surface
 * inline "incorrect — N tries left" / "code expired" etc.
 */
export const TransactionAuthGate = ({
  enabled,
  mode,
  purpose,
  onBehalfClientId,
  resourceId,
  terms,
  value,
  onChange,
  serverError,
}: Props) => {
  const requestSelfOtp = useRequestOtp();
  const requestClientOtp = useRequestClientOtp(onBehalfClientId);
  const isWm = mode === "wm-on-behalf";

  const scope = scopeOf(mode, purpose, onBehalfClientId, resourceId);
  const currentTerms = isWm ? termsKey(terms) : "";
  const liveSent = (key: string) => {
    const s = sentCodes.get(key);
    return s && s.expiresAt > Date.now() ? s : null;
  };
  // The last code for this client, purpose and receipt, while it's live:
  // coming back to this step keeps it.
  const [sent, setSent] = useState<SentCode | null>(() => liveSent(scope));
  const [shownScope, setShownScope] = useState(scope);
  if (shownScope !== scope) {
    setShownScope(scope);
    setSent(liveSent(scope));
  }

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!sent) return;
    let id = 0;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (t >= sent.expiresAt) window.clearInterval(id);
    };
    id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [sent]);

  const remainingSec = sent
    ? Math.max(0, Math.ceil((sent.expiresAt - now) / 1000))
    : 0;
  // A code sent before the quantity or price changed won't work.
  const staleTerms = sent !== null && sent.terms !== currentTerms;
  const noun = TERMS_NOUN[purpose] ?? "terms";

  // On behalf, the code request names the terms (the backend refuses it
  // without them).
  const needed = isWm ? TERMS_FIELD[purpose] : undefined;
  const termValue = needed ? terms?.[needed] : undefined;
  const termsMissing =
    needed !== undefined &&
    !(typeof termValue === "number" && Number.isFinite(termValue) && termValue > 0);

  const isSending = isWm
    ? requestClientOtp.isPending
    : requestSelfOtp.isPending;

  const handleSendCode = async () => {
    if (termsMissing) return;
    const payload: RequestOtpPayload = {
      purpose,
      ...(resourceId ? { resourceId } : {}),
      ...(isWm && terms?.quantity !== undefined
        ? { quantity: terms.quantity }
        : {}),
      ...(isWm && terms?.pricePerUnit !== undefined
        ? { pricePerUnit: terms.pricePerUnit }
        : {}),
    };
    let res: RequestOtpResponse;
    try {
      res = isWm
        ? await requestClientOtp.mutateAsync(payload)
        : await requestSelfOtp.mutateAsync(payload);
    } catch {
      return; // the hook shows the toast
    }
    const record: SentCode = {
      info: res,
      expiresAt: Date.now() + (res.expiresInSeconds ?? 0) * 1000,
      terms: currentTerms,
      label: terms?.label ?? null,
    };
    sentCodes.set(scope, record);
    setSent(record);
    setNow(Date.now());
    // Wipe any previously-typed OTP — it's against the burnt code.
    onChange({ ...value, otp: "" });
  };

  const inlineMessage = useMemo(
    () => mapErrorToCopy(serverError, isWm, noun),
    [serverError, isWm, noun],
  );

  if (!enabled) return null;

  const codeAlive = remainingSec > 0;
  const showSent = sent !== null && !staleTerms;

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
      {/* Heading */}
      <div className="flex items-start gap-3">
        <span className="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <ShieldTick size={16} color="currentColor" variant="Bold" />
        </span>
        <div className="flex flex-col gap-0.5">
          <h3 className="text-sm font-semibold text-gray-900">
            {isWm
              ? "The client confirms this"
              : "Confirm with two-factor authentication"}
          </h3>
          <p className="max-w-md text-sm text-gray-500">
            {isWm
              ? terms?.label
                ? `We'll send the client a one-time code, whether or not they use two-factor authentication. The email names this receipt and ${terms.label}, and the code works for those only. Ask them to read it out, then enter it below.`
                : "We'll send the client a one-time code, whether or not they use two-factor authentication. It works for this receipt only. Ask them to read it out, then enter it below."
              : "Enter your transaction PIN and the one-time code we send to your registered channel."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* PIN — client-self only */}
        {!isWm && (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-gray-700">
              Transaction PIN
            </span>
            <PinInput
              length={4}
              type="number"
              mask
              oneTimeCode={false}
              ariaLabel="Transaction PIN"
              value={value.pin}
              // Mantine echoes a reset from code (e.g. clearStaleAuth) as a
              // change; only real typing is passed on, so callers that
              // clear their error on change keep it showing.
              onChange={(pin) => {
                if (pin !== value.pin) onChange({ ...value, pin });
              }}
              size="sm"
              gap={6}
              styles={pinStyles}
            />
          </div>
        )}

        {/* OTP block */}
        <div className={`flex flex-col gap-2 ${isWm ? "md:col-span-2" : ""}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-gray-700">
              One-time code
            </span>
            <button
              type="button"
              onClick={handleSendCode}
              disabled={isSending || termsMissing}
              className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Sms size={12} color="currentColor" variant="Bold" />
              {showSent
                ? isSending
                  ? "Resending…"
                  : "Resend code"
                : isSending
                  ? "Sending…"
                  : staleTerms
                    ? "Send a new code"
                    : isWm
                      ? "Send code to client"
                      : "Send code"}
            </button>
          </div>
          <PinInput
            length={6}
            type="number"
            oneTimeCode
            ariaLabel="One-time code"
            value={value.otp}
            onChange={(otp) => {
              if (otp !== value.otp) onChange({ ...value, otp });
            }}
            size="sm"
            gap={6}
            styles={pinStyles}
          />
          {showSent && (
            <OtpStatusStrip
              deliveredTo={sent.info.deliveredTo}
              smsTo={sent.info.smsTo ?? null}
              codeAlive={codeAlive}
              remainingSec={remainingSec}
              isWm={isWm}
            />
          )}
          {termsMissing && (
            <span className="text-xs text-gray-500">
              Set the {noun} first. The code approves it.
            </span>
          )}
        </div>
      </div>

      {staleTerms && sent && (
        <div className="flex items-start gap-2.5 rounded-lg border border-warning-200 bg-warning-50 px-3 py-2.5">
          <Warning2
            size={16}
            color={semantic.warning[700]}
            variant="Bold"
            className="shrink-0"
          />
          <span className="text-sm text-warning-700">
            {sent.label && terms?.label
              ? `The code already sent was for ${sent.label}, not ${terms.label}, so it won't work. Send the client a new one.`
              : `The ${noun} changed after the code was sent, so it won't work. Send the client a new one.`}
          </span>
        </div>
      )}

      {inlineMessage && (
        <div className="flex items-start gap-2.5 rounded-lg border border-danger-200 bg-danger-50 px-3 py-2.5">
          <Warning2
            size={16}
            color={semantic.danger[700]}
            variant="Bold"
            className="shrink-0"
          />
          <span className="text-sm text-danger-700">
            {inlineMessage}
          </span>
        </div>
      )}
    </section>
  );
};

const OtpStatusStrip = ({
  deliveredTo,
  smsTo,
  codeAlive,
  remainingSec,
  isWm,
}: {
  deliveredTo: string | null;
  smsTo: string | null;
  codeAlive: boolean;
  remainingSec: number;
  isWm: boolean;
}) => {
  if (!deliveredTo) {
    // Defensive: backend ships `deliveredTo: null` when the target user has
    // 2FA off. We render a stub so the user knows a code was requested but
    // there's nothing to type — they should disable 2FA gating upstream.
    return (
      <span className="text-xs text-gray-500">
        If a code was sent, it&apos;ll arrive shortly.
      </span>
    );
  }

  const mm = Math.floor(remainingSec / 60);
  const ss = remainingSec % 60;
  const ttl = `${mm}:${ss.toString().padStart(2, "0")}`;

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="text-gray-500">
        {isWm ? "Sent to client at " : "Sent to "}
        <span className="font-medium text-gray-900">{deliveredTo}</span>
        {smsTo && (
          <>
            {" and "}
            <span className="font-medium text-gray-900 tabular-nums">
              {smsTo}
            </span>
          </>
        )}
      </span>
      <span
        className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-medium tabular-nums ${
          codeAlive
            ? "bg-success-50 text-success-700"
            : "bg-danger-50 text-danger-700"
        }`}
      >
        {codeAlive ? `expires in ${ttl}` : "expired — request a new code"}
      </span>
    </div>
  );
};

/** Inline copy for the most recent refusal: the shared copy for every
 *  code (attempts left, lock time), never the server's developer text. */
const mapErrorToCopy = (
  err: SecurityErrorBody | null | undefined,
  isWm: boolean,
  noun: string,
): string | null => {
  if (!err) return null;
  // On behalf, a code for other terms is refused as expired too.
  if (isWm && err.code === SEC_ERR.OTP_EXPIRED) {
    return `That code doesn't work any more: it expired, was already used, or was sent for a different ${noun}. Send the client a new code.`;
  }
  return (
    messageForCode(err.code, err as ErrorBody) ??
    "That didn't work. Please try again."
  );
};
