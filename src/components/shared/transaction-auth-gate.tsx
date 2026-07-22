"use client";

import { useEffect, useMemo, useState } from "react";
import { PinInput } from "@mantine/core";
import { ShieldTick, Sms, Warning2 } from "iconsax-reactjs";

import {
  RequestOtpResponse,
  SEC_ERR,
  SecErrCode,
  SecurityErrorBody,
  TransactionOtpPurpose,
} from "../../api/types/security";
import {
  useRequestClientOtp,
  useRequestOtp,
} from "../../hooks/security/use-security";

const pinStyles = {
  input: {
    width: "34px",
    height: "36px",
    fontSize: "15px",
    fontWeight: 600,
    color: "#101828",
    border: "1px solid #E4E7EC",
    borderRadius: "8px",
    boxShadow: "0 1px 2px rgba(16,24,40,0.04)",
    transition: "border-color 120ms ease, box-shadow 120ms ease",
  },
};

export type TransactionAuthValue = {
  pin: string;
  otp: string;
};

export type TransactionAuthMode = "client-self" | "wm-on-behalf";

interface Props {
  /** Renders nothing when false — the txn doesn't need any gating. */
  enabled: boolean;
  mode: TransactionAuthMode;
  purpose: TransactionOtpPurpose;
  /** Required for WM mode — the target client whose channel receives the OTP. */
  onBehalfClientId?: string;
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
  value,
  onChange,
  serverError,
}: Props) => {
  const requestSelfOtp = useRequestOtp();
  const requestClientOtp = useRequestClientOtp(onBehalfClientId);

  const [otpInfo, setOtpInfo] = useState<RequestOtpResponse | null>(null);
  const [remainingSec, setRemainingSec] = useState(0);
  const isWm = mode === "wm-on-behalf";

  // Reset transient state when the gate is mounted/disabled or the purpose
  // changes (e.g. user backs out of a flow and starts another).
  useEffect(() => {
    if (!enabled) {
      setOtpInfo(null);
      setRemainingSec(0);
    }
  }, [enabled, purpose]);

  // Live countdown for the masked-channel strip. Only ticks while we have
  // a positive `expiresInSeconds` from the server.
  useEffect(() => {
    if (remainingSec <= 0) return;
    const t = window.setInterval(() => {
      setRemainingSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [remainingSec]);

  const isSending = isWm
    ? requestClientOtp.isPending
    : requestSelfOtp.isPending;

  const handleSendCode = async () => {
    const res = isWm
      ? await requestClientOtp.mutateAsync({ purpose })
      : await requestSelfOtp.mutateAsync({ purpose });
    setOtpInfo(res);
    setRemainingSec(res.expiresInSeconds ?? 0);
    // Wipe any previously-typed OTP — it's against the burnt code.
    onChange({ ...value, otp: "" });
  };

  const inlineMessage = useMemo(
    () => mapErrorToCopy(serverError),
    [serverError],
  );

  if (!enabled) return null;

  const codeAlive = remainingSec > 0;

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#FBFAFF] via-white to-[#F4F3FF]/40 border border-[#E0DDFF]/70 rounded-2xl p-4 flex flex-col gap-4">
      <span
        aria-hidden
        className="pointer-events-none absolute -top-12 -right-10 w-40 h-40 rounded-full bg-[#7a4cff]/15 blur-3xl"
      />

      {/* Heading */}
      <div className="relative flex items-start gap-3">
        <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white border border-[#E0DDFF] text-[#5925DC] shadow-[0_1px_2px_rgba(89,37,220,0.12)]">
          <ShieldTick size={18} color="currentColor" variant="Bold" />
        </span>
        <div className="flex flex-col gap-0.5">
          <h3 className="text-sm font-bold tracking-tight text-[#101828]">
            Confirm with two-factor authentication
          </h3>
          <p className="text-xs text-[#475467] max-w-md leading-relaxed">
            {isWm
              ? "We'll send a one-time code to the client. Ask them to read it out, then enter it below."
              : "Enter your transaction PIN and the one-time code we send to your registered channel."}
          </p>
        </div>
      </div>

      <div className="relative grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* PIN — client-self only */}
        {!isWm && (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-[#344054]">
              Transaction PIN
            </span>
            <PinInput
              length={4}
              type="number"
              mask
              value={value.pin}
              onChange={(pin) => onChange({ ...value, pin })}
              size="sm"
              gap={6}
              styles={pinStyles}
            />
          </div>
        )}

        {/* OTP block */}
        <div className={`flex flex-col gap-2 ${isWm ? "md:col-span-2" : ""}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#344054]">
              One-time code
            </span>
            <button
              type="button"
              onClick={handleSendCode}
              disabled={isSending}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3850d9] hover:underline cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Sms size={12} color="currentColor" variant="Bold" />
              {otpInfo
                ? isSending
                  ? "Resending…"
                  : "Resend code"
                : isSending
                  ? "Sending…"
                  : isWm
                    ? "Send code to client"
                    : "Send code"}
            </button>
          </div>
          <PinInput
            length={6}
            type="number"
            value={value.otp}
            onChange={(otp) => onChange({ ...value, otp })}
            size="sm"
            gap={6}
            styles={pinStyles}
          />
          {otpInfo && (
            <OtpStatusStrip
              deliveredTo={otpInfo.deliveredTo}
              codeAlive={codeAlive}
              remainingSec={remainingSec}
              isWm={isWm}
            />
          )}
        </div>
      </div>

      {inlineMessage && (
        <div className="relative flex items-start gap-2.5 rounded-lg border border-[#FECDCA] bg-[#FEF3F2] px-3 py-2.5">
          <Warning2
            size={14}
            color="#B42318"
            variant="Bold"
            className="mt-0.5 shrink-0"
          />
          <span className="text-xs font-medium text-[#B42318]">
            {inlineMessage}
          </span>
        </div>
      )}
    </section>
  );
};

const OtpStatusStrip = ({
  deliveredTo,
  codeAlive,
  remainingSec,
  isWm,
}: {
  deliveredTo: string | null;
  codeAlive: boolean;
  remainingSec: number;
  isWm: boolean;
}) => {
  if (!deliveredTo) {
    // Defensive: backend ships `deliveredTo: null` when the target user has
    // 2FA off. We render a stub so the user knows a code was requested but
    // there's nothing to type — they should disable 2FA gating upstream.
    return (
      <span className="text-[11px] text-[#667085]">
        If a code was sent, it&apos;ll arrive shortly.
      </span>
    );
  }

  const mm = Math.floor(remainingSec / 60);
  const ss = remainingSec % 60;
  const ttl = `${mm}:${ss.toString().padStart(2, "0")}`;

  return (
    <div className="flex items-center gap-2 flex-wrap text-[11px]">
      <span className="text-[#475467]">
        {isWm ? "Sent to client at " : "Sent to "}
        <span className="font-semibold text-[#101828]">{deliveredTo}</span>
      </span>
      <span
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full font-semibold ring-1 ring-inset ${
          codeAlive
            ? "bg-[#ECFDF3] text-[#067647] ring-[#ABEFC6]"
            : "bg-[#FEF3F2] text-[#B42318] ring-[#FECDCA]"
        }`}
      >
        {codeAlive ? `expires in ${ttl}` : "expired — request a new code"}
      </span>
    </div>
  );
};

/** Map a SEC_ERR code to inline copy. Unknown codes fall back to the server's
 *  own message so the user gets *something* actionable. */
const mapErrorToCopy = (err?: SecurityErrorBody | null): string | null => {
  if (!err?.code) return err?.message ?? null;
  const code = err.code as SecErrCode | string;
  switch (code) {
    case SEC_ERR.PIN_REQUIRED:
      return "Enter your transaction PIN.";
    case SEC_ERR.PIN_FORMAT_INVALID:
      return "PIN must be 4 digits.";
    case SEC_ERR.PIN_INCORRECT:
      return "Incorrect PIN.";
    case SEC_ERR.PIN_NOT_SET:
      return "Set a transaction PIN in Settings first.";
    case SEC_ERR.OTP_REQUIRED:
      return "Enter the one-time code we sent.";
    case SEC_ERR.OTP_FORMAT_INVALID:
      return "Enter the 6-digit code.";
    case SEC_ERR.OTP_INVALID:
      return typeof err.attemptsRemaining === "number"
        ? `Incorrect code — ${err.attemptsRemaining} attempt${
            err.attemptsRemaining === 1 ? "" : "s"
          } remaining.`
        : "Incorrect code.";
    case SEC_ERR.OTP_EXPIRED:
      return "Code expired — request a new one.";
    case SEC_ERR.OTP_EXHAUSTED:
      return "Too many attempts — request a new code.";
    case SEC_ERR.PASSWORD_REQUIRED:
      return "Enter your password.";
    case SEC_ERR.PASSWORD_INCORRECT:
      return "Incorrect password.";
    default:
      return err.message ?? null;
  }
};
