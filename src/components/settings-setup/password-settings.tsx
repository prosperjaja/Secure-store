"use client";

import { useEffect, useState } from "react";
import { Modal, PinInput, Switch } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { Warning2, ShieldTick, Lock1, Sms, TickCircle } from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { TextInput } from "../ui/mantine/TextInput";
import { useChangePassword } from "../../hooks/users/use-change-password";
import { useAuth } from "../../contexts/auth-context";
import {
  useClearTransactionPin,
  useDisable2FA,
  useEnable2FA,
  useRequestOtp,
  useRotateTransactionPin,
  useSetTransactionPin,
} from "../../hooks/security/use-security";
import { SEC_ERR } from "../../api/types/security";
import { extractSecurityError } from "../../lib/security-error";
import { notifyError } from "../../lib/notifications";

const pinStyles = {
  input: {
    width: "50px",
    height: "44px",
    fontSize: "20px",
    fontWeight: 600,
    border: "1px solid #D0D5DD",
    borderRadius: "8px",
  },
};

export const PasswordSettings = () => {
  const { user } = useAuth();

  return (
    <div className="flex flex-col gap-5">
      <ChangePasswordSection />

      <TransactionPinSection
        pinSet={Boolean(user?.transactionPinSet)}
        twoFactorOn={Boolean(user?.twoFactorEnabled)}
      />

      <TwoFactorSection
        twoFactorOn={Boolean(user?.twoFactorEnabled)}
        pinSet={Boolean(user?.transactionPinSet)}
      />
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
 * Change-password section
 *
 * Three proofs:
 *   1. currentPassword (bcrypt verify)
 *   2. newPassword     (strength + ≠ current)
 *   3. otp             (consumed via SecurityService — purpose=CHANGE_PASSWORD)
 *
 * The OTP is REQUIRED even when the user has 2FA-on-transactions off —
 * CHANGE_PASSWORD is on the backend's ALWAYS_REQUIRE_OTP list. The code is
 * delivered to the user's `contactEmail` (their real inbox), not the
 * @securestore.com alias. We render the masked recipient inline so the user
 * knows exactly where to look.
 * ───────────────────────────────────────────────────────────── */

type StrengthScore = 0 | 1 | 2 | 3 | 4;

const scorePassword = (pw: string): StrengthScore => {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(s, 4) as StrengthScore;
};

const STRENGTH_META: Record<
  StrengthScore,
  { label: string; tone: string; bar: string }
> = {
  0: { label: "Too short", tone: "text-[#667085]", bar: "bg-[#E4E7EC]" },
  1: { label: "Weak", tone: "text-[#B42318]", bar: "bg-[#FDA29B]" },
  2: { label: "Fair", tone: "text-[#B54708]", bar: "bg-[#FDB022]" },
  3: { label: "Strong", tone: "text-[#067647]", bar: "bg-[#32D583]" },
  4: { label: "Very strong", tone: "text-[#067647]", bar: "bg-[#12B76A]" },
};

const ChangePasswordSection = () => {
  // 'compose' = entering currentPassword/newPassword;
  // 'verify'  = OTP issued, awaiting code + submit.
  const [phase, setPhase] = useState<"compose" | "verify">("compose");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [sentInfo, setSentInfo] = useState<{
    deliveredTo: string | null;
    channel: string | null;
    expiresInSeconds: number;
  } | null>(null);
  const [currentPwError, setCurrentPwError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);

  const requestOtp = useRequestOtp();
  const change = useChangePassword();

  // Reset transient errors as users edit affected fields. Avoids "stale red"
  // lingering after the user starts typing a new value.
  useEffect(() => {
    if (currentPwError) setCurrentPwError(null);
  }, [currentPassword]);
  useEffect(() => {
    if (otpError) setOtpError(null);
  }, [otp]);

  const strength = scorePassword(newPassword);
  const meta = STRENGTH_META[strength];

  const composeError = (): string | null => {
    if (!currentPassword) return "Enter your current password";
    if (!newPassword) return "Enter a new password";
    if (newPassword.length < 8)
      return "New password must be at least 8 characters";
    if (newPassword === currentPassword)
      return "New password must be different from the current one";
    if (newPassword !== confirmPassword) return "Passwords don't match";
    return null;
  };

  const handleRequestOtp = async () => {
    const err = composeError();
    if (err) {
      notifyError(new Error(err), "Check the form");
      return;
    }
    try {
      const res = await requestOtp.mutateAsync({ purpose: "CHANGE_PASSWORD" });
      setSentInfo({
        deliveredTo: res.deliveredTo,
        channel: res.channel,
        expiresInSeconds: res.expiresInSeconds,
      });
      setOtp("");
      setOtpError(null);
      setPhase("verify");
    } catch {
      // useRequestOtp surfaces the toast already.
    }
  };

  const handleResend = async () => {
    try {
      const res = await requestOtp.mutateAsync({ purpose: "CHANGE_PASSWORD" });
      setSentInfo({
        deliveredTo: res.deliveredTo,
        channel: res.channel,
        expiresInSeconds: res.expiresInSeconds,
      });
      setOtp("");
      setOtpError(null);
    } catch {
      /* noop — handled in hook */
    }
  };

  const handleSubmit = async () => {
    if (otp.length !== 6) {
      setOtpError("Enter the 6-digit code");
      return;
    }
    try {
      setOtpError(null);
      setCurrentPwError(null);
      await change.mutateAsync({
        currentPassword,
        newPassword,
        otp,
      });
      // Success — wipe everything so a stale code can't be re-submitted.
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setOtp("");
      setSentInfo(null);
      setPhase("compose");
    } catch (err) {
      const sec = extractSecurityError(err);
      if (
        sec?.code === SEC_ERR.PIN_INCORRECT ||
        sec?.code === SEC_ERR.PASSWORD_INCORRECT
      ) {
        // Backend reuses PIN_INCORRECT for the bcrypt check on this endpoint.
        // Bounce the user back to compose so they fix the wrong password —
        // the issued OTP is still live, so we keep sentInfo around.
        setCurrentPwError("That password doesn't match our records.");
        setPhase("compose");
      } else if (sec?.code === SEC_ERR.OTP_INVALID) {
        setOtpError(
          typeof sec.attemptsRemaining === "number"
            ? `Incorrect code — ${sec.attemptsRemaining} attempt${
                sec.attemptsRemaining === 1 ? "" : "s"
              } remaining.`
            : "Incorrect code.",
        );
      } else if (sec?.code === SEC_ERR.OTP_EXPIRED) {
        setOtpError("Code expired — request a new one.");
      } else if (sec?.code === SEC_ERR.OTP_EXHAUSTED) {
        setOtpError("Too many wrong attempts — request a fresh code.");
      } else {
        notifyError(err, "Couldn't change password");
      }
    }
  };

  const handleBackToCompose = () => {
    setPhase("compose");
    setOtp("");
    setOtpError(null);
  };

  const canRequestOtp =
    !!currentPassword &&
    !!newPassword &&
    newPassword.length >= 8 &&
    newPassword !== currentPassword &&
    newPassword === confirmPassword;

  return (
    <div className="relative bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-60"
      />
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-bold tracking-tight text-[#101828]">
            Password
          </h2>
          <p className="text-sm text-[#667085] max-w-xl">
            Update your sign-in password. We&apos;ll email a one-time code to
            confirm it&apos;s really you — required even when 2FA is off.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ring-1 ring-inset ${
            phase === "verify"
              ? "bg-[#EFF8FF] text-[#175CD3] ring-[#B2DDFF]"
              : "bg-[#F2F4F7] text-[#475467] ring-[#E4E7EC]"
          }`}
        >
          {phase === "verify" ? (
            <>
              <Sms size={12} color="currentColor" variant="Bold" />
              Awaiting code
            </>
          ) : (
            <>
              <Lock1 size={12} color="currentColor" variant="Bold" />
              Step 1 of 2
            </>
          )}
        </span>
      </div>

      <div className="flex flex-col gap-4 w-full md:w-[68%]">
        {/* ───── Step 1 — compose new password ───── */}
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
            Current password
          </label>
          <TextInput
            type="password"
            placeholder="Enter your current password"
            classNames={{ input: "!h-11" }}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.currentTarget.value)}
            disabled={phase === "verify"}
          />
          {currentPwError && <InlineError>{currentPwError}</InlineError>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              New password
            </label>
            <TextInput
              type="password"
              placeholder="At least 8 characters"
              classNames={{ input: "!h-11" }}
              value={newPassword}
              onChange={(e) => setNewPassword(e.currentTarget.value)}
              disabled={phase === "verify"}
            />
            {/* Strength meter — 4 segments, lights up as the score rises */}
            {newPassword && (
              <div className="flex flex-col gap-1 mt-0.5">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4].map((seg) => (
                    <span
                      key={seg}
                      className={`h-1 flex-1 rounded-full ${
                        seg <= strength ? meta.bar : "bg-[#E4E7EC]"
                      }`}
                    />
                  ))}
                </div>
                <span className={`text-[11px] font-semibold ${meta.tone}`}>
                  {meta.label}
                </span>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-[#344054]">
              Confirm new password
            </label>
            <TextInput
              type="password"
              placeholder="Re-enter the new password"
              classNames={{ input: "!h-11" }}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.currentTarget.value)}
              disabled={phase === "verify"}
            />
            {confirmPassword && confirmPassword !== newPassword && (
              <InlineError>Passwords don&apos;t match.</InlineError>
            )}
          </div>
        </div>

        {/* ───── Step 1 → 2 transition ───── */}
        {phase === "compose" && (
          <div className="flex items-center justify-start">
            <Button
              variant="primary"
              loading={requestOtp.isPending}
              disabled={!canRequestOtp || requestOtp.isPending}
              onClick={handleRequestOtp}
              classNames={{
                root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0 disabled:!opacity-50",
              }}
            >
              Continue — send code to my email
            </Button>
          </div>
        )}

        {/* ───── Step 2 — verify OTP ───── */}
        {phase === "verify" && (
          <div className="flex flex-col gap-4 rounded-xl border border-[#E0DDFF] bg-[#F7F5FF] p-4">
            {sentInfo?.deliveredTo ? (
              <div className="flex items-start gap-2.5">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white text-[#5925DC] ring-1 ring-inset ring-[#E0DDFF] flex-shrink-0">
                  <ShieldTick size={16} color="currentColor" variant="Bold" />
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#5925DC]">
                    Code sent
                  </span>
                  <p className="text-sm text-[#344054]">
                    We&apos;ve emailed a 6-digit code to{" "}
                    <span className="font-semibold text-[#101828]">
                      {sentInfo.deliveredTo}
                    </span>
                    . Enter it below to confirm the change.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2.5">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white text-[#5925DC] ring-1 ring-inset ring-[#E0DDFF] flex-shrink-0">
                  <Sms size={16} color="currentColor" variant="Bold" />
                </span>
                <p className="text-sm text-[#344054]">
                  Check the email we have on file for your one-time code.
                </p>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-[#344054]">
                One-time code
              </span>
              <PinInput
                length={6}
                type="number"
                value={otp}
                onChange={setOtp}
                size="lg"
                styles={pinStyles}
              />
              {otpError && <InlineError>{otpError}</InlineError>}
            </div>

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleBackToCompose}
                  disabled={change.isPending}
                  className="text-xs font-semibold text-[#475467] hover:underline cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  ← Edit passwords
                </button>
                <span className="text-[#D0D5DD]">·</span>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={requestOtp.isPending || change.isPending}
                  className="text-xs font-semibold text-[#3850d9] hover:underline cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {requestOtp.isPending ? "Sending…" : "Resend code"}
                </button>
              </div>
              <Button
                variant="primary"
                loading={change.isPending}
                disabled={otp.length !== 6 || change.isPending}
                onClick={handleSubmit}
                leftSection={
                  !change.isPending ? (
                    <TickCircle size={16} color="#fff" variant="Bold" />
                  ) : undefined
                }
                classNames={{
                  root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0 disabled:!opacity-50",
                }}
              >
                Confirm & update password
              </Button>
            </div>
          </div>
        )}

        {/* ───── Trust footer ───── */}
        <div className="flex items-start gap-2 rounded-lg border border-[#E4E7EC] bg-[#F9FAFB] px-3 py-2.5">
          <ShieldTick size={14} color="#475467" variant="Bold" />
          <span className="text-[11px] text-[#475467] leading-relaxed">
            Even on a shared device, a password change requires the one-time
            code we send to your inbox — no one with just your session can
            silently rotate the password.
          </span>
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
 * Transaction PIN section
 *   - No PIN yet           → "Set PIN" (password + new pin)
 *   - PIN set, 2FA off     → "Change PIN" + "Clear PIN"
 *   - PIN set, 2FA on      → "Change PIN" only; clear blocked
 * ───────────────────────────────────────────────────────────── */

const TransactionPinSection = ({
  pinSet,
  twoFactorOn,
}: {
  pinSet: boolean;
  twoFactorOn: boolean;
}) => {
  const [mode, setMode] = useState<"idle" | "set" | "change" | "clear">("idle");
  const [password, setPassword] = useState("");
  const [currentPin, setCurrentPin] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [clearBlocked, setClearBlocked] = useState(false);

  const setPinMut = useSetTransactionPin();
  const rotatePinMut = useRotateTransactionPin();
  const clearPinMut = useClearTransactionPin();

  // Reset whenever the section's view-state changes — avoids stale PIN
  // chars carrying over between Set / Change / Clear modes.
  useEffect(() => {
    setPassword("");
    setCurrentPin("");
    setPin("");
    setConfirmPin("");
    setClearBlocked(false);
  }, [mode]);

  // If 2FA flips off externally (e.g. via this same page) while Clear was
  // blocked, drop the inline hint.
  useEffect(() => {
    if (!twoFactorOn) setClearBlocked(false);
  }, [twoFactorOn]);

  const handleSet = async () => {
    if (!password || pin.length !== 4 || pin !== confirmPin) return;
    await setPinMut.mutateAsync({ password, pin });
    setMode("idle");
  };

  const handleChange = async () => {
    if (
      !password ||
      currentPin.length !== 4 ||
      pin.length !== 4 ||
      pin !== confirmPin
    )
      return;
    await rotatePinMut.mutateAsync({
      password,
      currentPin,
      newPin: pin,
    });
    setMode("idle");
  };

  const handleClear = async () => {
    if (!password) return;
    try {
      await clearPinMut.mutateAsync({ password });
      setMode("idle");
    } catch (err) {
      const sec = extractSecurityError(err);
      if (sec?.code === SEC_ERR.PIN_LOCKED_BY_2FA) {
        // Inline hint — don't fire a toast.
        setClearBlocked(true);
      } else {
        notifyError(err, "Couldn't clear PIN");
      }
    }
  };

  const isBusy =
    setPinMut.isPending || rotatePinMut.isPending || clearPinMut.isPending;

  return (
    <div className="relative bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#12B76A] via-[#3CCB7F] to-[#12B76A] opacity-60"
      />
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex flex-col gap-1">
          <h3 className="text-base font-bold tracking-tight text-[#101828]">
            Transaction PIN
          </h3>
          <p className="text-sm text-[#667085]">
            A 4-digit code that proves it&apos;s you on every transaction when
            two-factor auth is on.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ring-1 ring-inset ${
            pinSet
              ? "bg-[#ECFDF3] text-[#067647] ring-[#ABEFC6]"
              : "bg-[#F2F4F7] text-[#475467] ring-[#E4E7EC]"
          }`}
        >
          <Lock1 size={12} color="currentColor" variant="Bold" />
          {pinSet ? "PIN set" : "No PIN yet"}
        </span>
      </div>

      {mode === "idle" && (
        <div className="flex items-center gap-3 flex-wrap">
          {!pinSet ? (
            <Button
              variant="primary"
              onClick={() => setMode("set")}
              classNames={{
                root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0",
              }}
            >
              Set transaction PIN
            </Button>
          ) : (
            <>
              <Button
                variant="primary"
                onClick={() => setMode("change")}
                classNames={{
                  root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0",
                }}
              >
                Change PIN
              </Button>
              <Button
                variant="outline"
                onClick={() => setMode("clear")}
                disabled={twoFactorOn}
                title={
                  twoFactorOn
                    ? "Disable two-factor authentication first to clear your PIN."
                    : undefined
                }
                classNames={{
                  root: "!rounded-lg !border-[#FECDCA] !text-[#B42318] hover:!bg-[#FEF3F2] disabled:!opacity-60",
                }}
              >
                Clear PIN
              </Button>
            </>
          )}
        </div>
      )}

      {/* Set / Change forms inline so users see what they're submitting */}
      {mode === "set" && (
        <div className="flex flex-col gap-4">
          <PasswordField value={password} onChange={setPassword} />
          <PinField label="New PIN" value={pin} onChange={setPin} />
          <PinField
            label="Confirm new PIN"
            value={confirmPin}
            onChange={setConfirmPin}
          />
          {pin && confirmPin && pin !== confirmPin && (
            <InlineError>PINs don&apos;t match.</InlineError>
          )}
          <FormActions
            isBusy={isBusy}
            onCancel={() => setMode("idle")}
            onSubmit={handleSet}
            submitLabel="Set PIN"
            canSubmit={!!password && pin.length === 4 && pin === confirmPin}
          />
        </div>
      )}

      {mode === "change" && (
        <div className="flex flex-col gap-4">
          <PasswordField value={password} onChange={setPassword} />
          <PinField
            label="Current PIN"
            value={currentPin}
            onChange={setCurrentPin}
          />
          <PinField label="New PIN" value={pin} onChange={setPin} />
          <PinField
            label="Confirm new PIN"
            value={confirmPin}
            onChange={setConfirmPin}
          />
          {pin && confirmPin && pin !== confirmPin && (
            <InlineError>PINs don&apos;t match.</InlineError>
          )}
          {pin && currentPin && pin === currentPin && (
            <InlineError>
              New PIN must be different from the current one.
            </InlineError>
          )}
          <FormActions
            isBusy={isBusy}
            onCancel={() => setMode("idle")}
            onSubmit={handleChange}
            submitLabel="Update PIN"
            canSubmit={
              !!password &&
              currentPin.length === 4 &&
              pin.length === 4 &&
              pin === confirmPin &&
              pin !== currentPin
            }
          />
        </div>
      )}

      {mode === "clear" && (
        <div className="flex flex-col gap-4">
          <PasswordField value={password} onChange={setPassword} />
          {clearBlocked && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#FEDF89] bg-[#FFFAEB] px-3 py-2.5">
              <Warning2 size={16} color="#B54708" variant="Bold" />
              <div className="flex flex-col gap-0.5 text-xs">
                <span className="font-semibold text-[#B54708]">
                  Disable two-factor authentication first.
                </span>
                <span className="text-[#93370D]">
                  Your PIN is locked while 2FA is on — turn 2FA off below, then
                  come back to clear it.
                </span>
              </div>
            </div>
          )}
          <FormActions
            isBusy={isBusy}
            destructive
            onCancel={() => setMode("idle")}
            onSubmit={handleClear}
            submitLabel="Clear PIN"
            canSubmit={!!password && !clearBlocked}
          />
        </div>
      )}
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
 * Two-factor section
 *   - Enable: prompt for password, POST /me/two-factor/enable
 *   - Disable: request OTP (purpose=DISABLE_2FA), enter OTP, POST disable
 * ───────────────────────────────────────────────────────────── */

const TwoFactorSection = ({
  twoFactorOn,
  pinSet,
}: {
  twoFactorOn: boolean;
  pinSet: boolean;
}) => {
  const [enableOpened, enableHandle] = useDisclosure(false);
  const [disableOpened, disableHandle] = useDisclosure(false);

  return (
    <div className="relative bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#F79009] via-[#FDB022] to-[#F79009] opacity-60"
      />
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex flex-col gap-1.5">
          <h3 className="text-base font-bold tracking-tight text-[#101828]">
            Two-factor authentication
          </h3>
          <p className="text-sm text-[#667085] max-w-xl">
            Adds a one-time code, delivered to your registered channel, on top
            of your PIN when you withdraw, take a loan, or trade. Heavily
            recommended.
          </p>
        </div>
        <Switch
          checked={twoFactorOn}
          disabled={!pinSet}
          onChange={() => {
            if (twoFactorOn) disableHandle.open();
            else enableHandle.open();
          }}
          size="lg"
          color="indigo"
          styles={{ track: { cursor: pinSet ? "pointer" : "not-allowed" } }}
        />
      </div>

      {!pinSet && (
        <div className="flex items-start gap-2 rounded-lg border border-[#FEDF89] bg-[#FFFAEB] px-3 py-2.5">
          <Warning2 size={14} color="#B54708" variant="Bold" />
          <span className="text-xs text-[#93370D]">
            Set a transaction PIN first — 2FA layers on top of it.
          </span>
        </div>
      )}

      <Enable2FAModal opened={enableOpened} onClose={enableHandle.close} />
      <Disable2FAModal opened={disableOpened} onClose={disableHandle.close} />
    </div>
  );
};

const Enable2FAModal = ({
  opened,
  onClose,
}: {
  opened: boolean;
  onClose: () => void;
}) => {
  const [password, setPassword] = useState("");
  const enable = useEnable2FA();

  useEffect(() => {
    if (!opened) setPassword("");
  }, [opened]);

  const handleConfirm = async () => {
    if (!password) return;
    await enable.mutateAsync({ password });
    onClose();
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Enable two-factor authentication"
      centered
      size="md"
      styles={{
        title: { fontSize: 16, fontWeight: 700, color: "#101828" },
      }}
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-[#667085]">
          Enter your account password to turn 2FA on. From now on every
          withdrawal, loan and trade will need a fresh one-time code.
        </p>
        <PasswordField value={password} onChange={setPassword} />
        <FormActions
          isBusy={enable.isPending}
          onCancel={onClose}
          onSubmit={handleConfirm}
          submitLabel="Enable 2FA"
          canSubmit={!!password}
        />
      </div>
    </Modal>
  );
};

const Disable2FAModal = ({
  opened,
  onClose,
}: {
  opened: boolean;
  onClose: () => void;
}) => {
  const [step, setStep] = useState<"send" | "verify">("send");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [sentInfo, setSentInfo] = useState<{
    deliveredTo: string | null;
    expiresInSeconds: number;
  } | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);

  const requestOtp = useRequestOtp();
  const disable = useDisable2FA();

  useEffect(() => {
    if (!opened) {
      setStep("send");
      setPassword("");
      setOtp("");
      setSentInfo(null);
      setOtpError(null);
    }
  }, [opened]);

  const handleSendCode = async () => {
    const res = await requestOtp.mutateAsync({ purpose: "DISABLE_2FA" });
    setSentInfo({
      deliveredTo: res.deliveredTo,
      expiresInSeconds: res.expiresInSeconds,
    });
    setStep("verify");
  };

  const handleConfirm = async () => {
    if (!password || otp.length !== 6) return;
    try {
      setOtpError(null);
      await disable.mutateAsync({ password, otp });
      onClose();
    } catch (err) {
      const sec = extractSecurityError(err);
      if (sec?.code === SEC_ERR.OTP_INVALID) {
        setOtpError(
          typeof sec.attemptsRemaining === "number"
            ? `Incorrect code — ${sec.attemptsRemaining} attempt${
                sec.attemptsRemaining === 1 ? "" : "s"
              } remaining.`
            : "Incorrect code.",
        );
      } else if (sec?.code === SEC_ERR.OTP_EXPIRED) {
        setOtpError("Code expired — request a new one.");
      } else if (sec?.code === SEC_ERR.OTP_EXHAUSTED) {
        setOtpError("Too many attempts — request a new code.");
      } else {
        notifyError(err, "Couldn't disable 2FA");
      }
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Disable two-factor authentication"
      centered
      size="md"
      styles={{
        title: { fontSize: 16, fontWeight: 700, color: "#101828" },
      }}
    >
      {step === "send" && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-[#667085]">
            We&apos;ll send a one-time code to your registered channel.
            You&apos;ll need it on the next step along with your password.
          </p>
          <FormActions
            isBusy={requestOtp.isPending}
            destructive
            onCancel={onClose}
            onSubmit={handleSendCode}
            submitLabel="Send code"
            canSubmit
          />
        </div>
      )}

      {step === "verify" && (
        <div className="flex flex-col gap-4">
          {sentInfo?.deliveredTo && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#B2DDFF] bg-[#EFF8FF] px-3 py-2.5">
              <ShieldTick size={16} color="#175CD3" variant="Bold" />
              <span className="text-xs text-[#175CD3]">
                Code sent to{" "}
                <span className="font-semibold">{sentInfo.deliveredTo}</span>.
                Enter it below along with your password.
              </span>
            </div>
          )}
          <PasswordField value={password} onChange={setPassword} />
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-[#344054]">
              One-time code
            </span>
            <PinInput
              length={6}
              type="number"
              value={otp}
              onChange={setOtp}
              size="lg"
              styles={pinStyles}
            />
            {otpError && <InlineError>{otpError}</InlineError>}
          </div>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <button
              type="button"
              onClick={handleSendCode}
              disabled={requestOtp.isPending}
              className="text-xs font-semibold text-[#3850d9] hover:underline cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {requestOtp.isPending ? "Sending…" : "Resend code"}
            </button>
            <FormActions
              isBusy={disable.isPending}
              destructive
              onCancel={onClose}
              onSubmit={handleConfirm}
              submitLabel="Disable 2FA"
              canSubmit={!!password && otp.length === 6}
            />
          </div>
        </div>
      )}
    </Modal>
  );
};

/* ─────────────────────────────────────────────────────────────
 * Shared bits
 * ───────────────────────────────────────────────────────────── */

const PasswordField = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) => (
  <div className="flex flex-col gap-2">
    <label className="text-sm font-medium text-[#344054]">
      Account password
    </label>
    <TextInput
      type="password"
      placeholder="Enter your password"
      classNames={{ input: "!h-11" }}
      value={value}
      onChange={(e) => onChange(e.currentTarget.value)}
    />
  </div>
);

const PinField = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) => (
  <div className="flex flex-col gap-2">
    <span className="text-sm font-medium text-[#344054]">{label}</span>
    <PinInput
      length={4}
      type="number"
      value={value}
      onChange={onChange}
      size="lg"
      styles={pinStyles}
    />
  </div>
);

const InlineError = ({ children }: { children: React.ReactNode }) => (
  <span className="text-xs font-medium text-[#B42318]">{children}</span>
);

const FormActions = ({
  isBusy,
  destructive,
  onCancel,
  onSubmit,
  submitLabel,
  canSubmit,
}: {
  isBusy: boolean;
  destructive?: boolean;
  onCancel: () => void;
  onSubmit: () => void;
  submitLabel: string;
  canSubmit: boolean;
}) => (
  <div className="flex items-center justify-end gap-3">
    <Button
      variant="outline"
      onClick={onCancel}
      disabled={isBusy}
      classNames={{ root: "!rounded-lg !border-[#D0D5DD] !px-4" }}
    >
      Cancel
    </Button>
    <Button
      variant="primary"
      loading={isBusy}
      disabled={!canSubmit || isBusy}
      onClick={onSubmit}
      classNames={{
        root: destructive
          ? "!bg-gradient-to-br !from-[#B42318] !to-[#912018] hover:!opacity-95 !rounded-lg !text-white !border-0 disabled:!opacity-50"
          : "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0 disabled:!opacity-50",
      }}
    >
      {submitLabel}
    </Button>
  </div>
);
