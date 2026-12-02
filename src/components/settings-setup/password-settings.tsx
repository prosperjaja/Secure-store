"use client";

import { useEffect, useState } from "react";
import { Modal, PinInput, Switch } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { Warning2, ShieldTick, Lock1, Sms, TickCircle } from "iconsax-reactjs";

import clsx from "clsx";

import { Button } from "../ui/mantine/button";
import { Card } from "../ui/page";
import { gray, semantic } from "../ui/tokens";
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
import {
  PASSWORD_RULE_MESSAGE,
  meetsPasswordRule,
} from "../../lib/password-rule";

const pinStyles = {
  input: {
    width: "44px",
    height: "44px",
    fontSize: "18px",
    fontWeight: 600,
    color: gray[900],
    border: `1px solid ${gray[300]}`,
    borderRadius: "8px",
  },
};

/** Small status chip shown in a section header. */
const StatusChip = ({
  tone,
  icon,
  children,
}: {
  tone: "neutral" | "success" | "info";
  icon: React.ReactNode;
  children: React.ReactNode;
}) => (
  <span
    className={clsx(
      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
      tone === "success" && "bg-success-50 text-success-700",
      tone === "info" && "bg-info-50 text-info-700",
      tone === "neutral" && "bg-gray-100 text-gray-600"
    )}
  >
    {icon}
    {children}
  </span>
);

export const PasswordSettings = () => {
  const { user } = useAuth();

  return (
    <div className="flex flex-col gap-6">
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
  // "Strong" only once the password meets the rule.
  return Math.min(s, meetsPasswordRule(pw) ? 4 : 2) as StrengthScore;
};

const STRENGTH_META: Record<
  StrengthScore,
  { label: string; tone: string; bar: string }
> = {
  0: { label: "Too short", tone: "text-gray-500", bar: "bg-gray-200" },
  1: { label: "Weak", tone: "text-danger-700", bar: "bg-danger-300" },
  2: { label: "Fair", tone: "text-warning-700", bar: "bg-warning-400" },
  3: { label: "Strong", tone: "text-success-700", bar: "bg-success-400" },
  4: { label: "Very strong", tone: "text-success-700", bar: "bg-success-500" },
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
  // The rule shows under the new password once the field has been left.
  const [newPwTouched, setNewPwTouched] = useState(false);

  const requestOtp = useRequestOtp();
  const change = useChangePassword();

  // Reset transient errors as users edit affected fields. Avoids "stale red"
  // lingering after the user starts typing a new value.
  useEffect(() => {
    if (currentPwError) setCurrentPwError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPassword]);
  useEffect(() => {
    if (otpError) setOtpError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp]);

  const strength = scorePassword(newPassword);
  const meta = STRENGTH_META[strength];

  const composeError = (): string | null => {
    if (!currentPassword) return "Enter your current password";
    if (!newPassword) return "Enter a new password";
    if (!meetsPasswordRule(newPassword)) return PASSWORD_RULE_MESSAGE;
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
      setNewPwTouched(false);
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
    meetsPasswordRule(newPassword) &&
    newPassword !== currentPassword &&
    newPassword === confirmPassword;

  return (
    <Card
      title="Password"
      description="Update your sign-in password. We'll email a one-time code to confirm it's really you, even when 2FA is off."
      actions={
        phase === "verify" ? (
          <StatusChip
            tone="info"
            icon={<Sms size={12} color="currentColor" variant="Bold" />}
          >
            Awaiting code
          </StatusChip>
        ) : (
          <StatusChip
            tone="neutral"
            icon={<Lock1 size={12} color="currentColor" variant="Bold" />}
          >
            Step 1 of 2
          </StatusChip>
        )
      }
    >
      <div className="flex w-full max-w-xl flex-col gap-4">
        {/* ───── Step 1 — compose new password ───── */}
        <TextInput
          type="password"
          autoComplete="current-password"
          label="Current password"
          placeholder="Enter your current password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.currentTarget.value)}
          disabled={phase === "verify"}
          error={currentPwError ?? undefined}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <TextInput
              type="password"
              autoComplete="new-password"
              label="New password"
              placeholder="At least 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.currentTarget.value)}
              onBlur={() => setNewPwTouched(true)}
              disabled={phase === "verify"}
              error={
                newPwTouched && newPassword && !meetsPasswordRule(newPassword)
                  ? PASSWORD_RULE_MESSAGE
                  : undefined
              }
            />
            {/* Strength meter — 4 segments, lights up as the score rises */}
            {newPassword && (
              <div className="flex flex-col gap-1 mt-0.5">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4].map((seg) => (
                    <span
                      key={seg}
                      className={`h-1 flex-1 rounded-full ${
                        seg <= strength ? meta.bar : "bg-gray-200"
                      }`}
                    />
                  ))}
                </div>
                <span className={`text-xs font-medium ${meta.tone}`}>
                  {meta.label}
                </span>
              </div>
            )}
          </div>
          <TextInput
            type="password"
            autoComplete="new-password"
            label="Confirm new password"
            placeholder="Re-enter the new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.currentTarget.value)}
            disabled={phase === "verify"}
            error={
              confirmPassword && confirmPassword !== newPassword
                ? "Passwords don't match."
                : undefined
            }
          />
        </div>

        {/* ───── Step 1 → 2 transition ───── */}
        {phase === "compose" && (
          <div className="flex items-center justify-start">
            <Button
              variant="primary"
              loading={requestOtp.isPending}
              disabled={!canRequestOtp || requestOtp.isPending}
              onClick={handleRequestOtp}
            >
              Send code to my email
            </Button>
          </div>
        )}

        {/* ───── Step 2 — verify OTP ───── */}
        {phase === "verify" && (
          <div className="flex flex-col gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
            {sentInfo?.deliveredTo ? (
              <div className="flex items-start gap-2.5">
                <span className="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                  <ShieldTick size={16} color="currentColor" variant="Bold" />
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-gray-900">
                    Code sent
                  </span>
                  <p className="text-sm text-gray-700">
                    We&apos;ve emailed a 6-digit code to{" "}
                    <span className="font-semibold text-gray-900">
                      {sentInfo.deliveredTo}
                    </span>
                    . Enter it below to confirm the change.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2.5">
                <span className="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                  <Sms size={16} color="currentColor" variant="Bold" />
                </span>
                <p className="text-sm text-gray-700">
                  Check the email we have on file for your one-time code.
                </p>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-gray-700">
                One-time code
              </span>
              <PinInput
                length={6}
                type="number"
                ariaLabel="One-time code"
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
                  className="cursor-pointer text-sm font-medium text-gray-600 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Edit passwords
                </button>
                <span className="text-gray-300">·</span>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={requestOtp.isPending || change.isPending}
                  className="cursor-pointer text-sm font-medium text-brand-700 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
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
                    <TickCircle size={16} color="currentColor" variant="Bold" />
                  ) : undefined
                }
              >
                Confirm & update password
              </Button>
            </div>
          </div>
        )}

        {/* ───── Trust footer ───── */}
        <div className="flex items-start gap-2 text-gray-500">
          <ShieldTick
            size={14}
            color={gray[500]}
            variant="Bold"
            className="mt-0.5 flex-shrink-0"
          />
          <span className="text-xs">
            Even on a shared device, a password change requires the one-time
            code we send to your inbox — no one with just your session can
            silently rotate the password.
          </span>
        </div>
      </div>
    </Card>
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

  // The hooks toast their own errors (a wrong password is 403
  // PASSWORD_INCORRECT); the catch only keeps the form open.
  const handleSet = async () => {
    if (!password || pin.length !== 4 || pin !== confirmPin) return;
    try {
      await setPinMut.mutateAsync({ password, pin });
      setMode("idle");
    } catch {
      /* toasted by useSetTransactionPin */
    }
  };

  const handleChange = async () => {
    if (
      !password ||
      currentPin.length !== 4 ||
      pin.length !== 4 ||
      pin !== confirmPin
    )
      return;
    try {
      await rotatePinMut.mutateAsync({
        password,
        currentPin,
        newPin: pin,
      });
      setMode("idle");
    } catch (err) {
      // Toasted by useRotateTransactionPin (attempts left, or the 15-minute
      // lock). A wrong or locked current PIN has to be typed again.
      const code = extractSecurityError(err)?.code;
      if (code === SEC_ERR.PIN_INCORRECT || code === SEC_ERR.PIN_LOCKED) {
        setCurrentPin("");
      }
    }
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
    <Card
      title="Transaction PIN"
      description="A 4-digit code that proves it's you on every transaction when two-factor auth is on."
      actions={
        <StatusChip
          tone={pinSet ? "success" : "neutral"}
          icon={<Lock1 size={12} color="currentColor" variant="Bold" />}
        >
          {pinSet ? "PIN set" : "No PIN yet"}
        </StatusChip>
      }
      bodyClassName="flex flex-col gap-4"
    >

      {mode === "idle" && (
        <div className="flex items-center gap-3 flex-wrap">
          {!pinSet ? (
            <Button variant="primary" onClick={() => setMode("set")}>
              Set transaction PIN
            </Button>
          ) : (
            <>
              <Button variant="default" onClick={() => setMode("change")}>
                Change PIN
              </Button>
              <Button
                variant="subtle"
                onClick={() => setMode("clear")}
                disabled={twoFactorOn}
                title={
                  twoFactorOn
                    ? "Disable two-factor authentication first to clear your PIN."
                    : undefined
                }
                className={twoFactorOn ? undefined : "!text-danger-700"}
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
            <div className="flex items-start gap-2.5 rounded-lg border border-warning-200 bg-warning-50 px-3 py-2.5">
              <Warning2
                size={16}
                color={semantic.warning[700]}
                variant="Bold"
                className="flex-shrink-0"
              />
              <div className="flex flex-col gap-0.5 text-sm">
                <span className="font-semibold text-warning-700">
                  Disable two-factor authentication first.
                </span>
                <span className="text-warning-800">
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
    </Card>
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
    <Card bodyClassName="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-base font-semibold tracking-tight text-gray-900">
            Two-factor authentication
          </h2>
          <p className="max-w-xl text-sm text-gray-500">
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
          size="md"
          color="brand"
          aria-label="Two-factor authentication"
          className="mt-0.5 flex-shrink-0"
          styles={{ track: { cursor: pinSet ? "pointer" : "not-allowed" } }}
        />
      </div>

      {!pinSet && (
        <div className="flex items-start gap-2 rounded-lg border border-warning-200 bg-warning-50 px-3 py-2.5">
          <Warning2
            size={16}
            color={semantic.warning[700]}
            variant="Bold"
            className="flex-shrink-0"
          />
          <span className="text-sm text-warning-800">
            Set a transaction PIN first — 2FA layers on top of it.
          </span>
        </div>
      )}

      <Enable2FAModal opened={enableOpened} onClose={enableHandle.close} />
      <Disable2FAModal opened={disableOpened} onClose={disableHandle.close} />
    </Card>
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
    try {
      await enable.mutateAsync({ password });
      onClose();
    } catch {
      /* toasted by useEnable2FA; the modal stays open to retry */
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Enable two-factor authentication"
      centered
      size="md"
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm text-gray-500">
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
    try {
      const res = await requestOtp.mutateAsync({ purpose: "DISABLE_2FA" });
      setSentInfo({
        deliveredTo: res.deliveredTo,
        expiresInSeconds: res.expiresInSeconds,
      });
      setStep("verify");
    } catch {
      /* toasted by useRequestOtp */
    }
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
    >
      {step === "send" && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-gray-500">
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
            <div className="flex items-start gap-2.5 rounded-lg border border-info-200 bg-info-50 px-3 py-2.5">
              <ShieldTick
                size={16}
                color={semantic.info[700]}
                variant="Bold"
                className="flex-shrink-0"
              />
              <span className="text-sm text-info-700">
                Code sent to{" "}
                <span className="font-semibold">{sentInfo.deliveredTo}</span>.
                Enter it below along with your password.
              </span>
            </div>
          )}
          <PasswordField value={password} onChange={setPassword} />
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-gray-700">
              One-time code
            </span>
            <PinInput
              length={6}
              type="number"
              ariaLabel="One-time code"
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
              className="cursor-pointer text-sm font-medium text-brand-700 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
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
  <TextInput
    type="password"
    autoComplete="current-password"
    label="Account password"
    placeholder="Enter your password"
    value={value}
    onChange={(e) => onChange(e.currentTarget.value)}
  />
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
    <span className="text-sm font-medium text-gray-700">{label}</span>
    {/* A PIN is a secret, not a one-time code: mask it, and keep
        browsers from offering to fill it from a text message (R-30). */}
    <PinInput
      length={4}
      type="number"
      mask
      oneTimeCode={false}
      ariaLabel={label}
      value={value}
      onChange={onChange}
      size="lg"
      styles={pinStyles}
    />
  </div>
);

const InlineError = ({ children }: { children: React.ReactNode }) => (
  <span className="text-[13px] text-danger-600">{children}</span>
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
  <div className="flex items-center justify-end gap-2">
    <Button variant="default" onClick={onCancel} disabled={isBusy}>
      Cancel
    </Button>
    <Button
      variant={destructive ? "danger" : "primary"}
      loading={isBusy}
      disabled={!canSubmit || isBusy}
      onClick={onSubmit}
    >
      {submitLabel}
    </Button>
  </div>
);
