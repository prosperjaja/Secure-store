"use client";

import { useState } from "react";
import {
  Copy,
  TickCircle,
  Bank,
  ShieldTick,
  MoneyRecive,
} from "iconsax-reactjs";
import { motion } from "framer-motion";

import { Button } from "../ui/mantine/button";
import { useWithdrawal } from "./withdrawal-context";
import { useConfirmWithdrawalPayment } from "../../hooks/withdrawals/use-confirm-withdrawal-payment";
import { useWmClient } from "../../hooks/wm/use-wm-client";
import {
  TransactionAuthGate,
  TransactionAuthValue,
} from "../shared/transaction-auth-gate";
import { SecurityErrorBody } from "../../api/types/security";
import { extractSecurityError } from "../../lib/security-error";
import {
  WITHDRAWAL_ERR,
  extractWithdrawalError,
} from "../../lib/withdrawal-error";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { formatCurrency } from "./fee-utils";

// Demo-only payment rail. The backend does not yet return bank details in
// the create-withdrawal response, so we surface the Fairmoney demo account
// that matches the product spec.
const DEMO_PAYMENT = {
  bankName: "Fairmoney Microfinance Bank LTD",
  accountNumber: "1234567890",
  accountName: "John Doe",
};

const Detail = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-center justify-between py-3 border-b border-dashed border-gray-200 last:border-0">
    <span className="text-xs font-medium text-[#667085]">{label}</span>
    <span className="text-sm font-semibold text-[#101828]">{value}</span>
  </div>
);

export const Step3Payment = () => {
  const { withdrawal, calculation, back, goToStep, onBehalfClientId } =
    useWithdrawal();
  const confirm = useConfirmWithdrawalPayment();
  const [copied, setCopied] = useState(false);
  const isOnBehalf = Boolean(onBehalfClientId);

  // Only WM on-behalf confirms need OTP gating — the client-self path is
  // implicitly the client clicking "I've paid" and the backend doesn't
  // require an OTP there.
  const wmClient = useWmClient(isOnBehalf ? (onBehalfClientId ?? null) : null);
  const confirmTwoFactorEnabled =
    isOnBehalf && Boolean(wmClient.data?.security?.twoFactorEnabled);
  const [authValue, setAuthValue] = useState<TransactionAuthValue>({
    pin: "",
    otp: "",
  });
  const [authError, setAuthError] = useState<SecurityErrorBody | null>(null);
  const handleAuthChange = (next: TransactionAuthValue) => {
    setAuthValue(next);
    if (authError) setAuthError(null);
  };
  const gateSatisfied =
    !confirmTwoFactorEnabled || authValue.otp.length === 6;

  if (!withdrawal) {
    return (
      <div className="flex flex-col gap-4 max-w-[720px]">
        <p className="text-sm text-[#667085]">
          We couldn&apos;t find an in-progress withdrawal. Please start again.
        </p>
        <div>
          <Button
            variant="primary"
            onClick={() => goToStep(1)}
            classNames={{
              root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !px-6 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0",
            }}
          >
            Start over
          </Button>
        </div>
      </div>
    );
  }

  const amount = calculation?.totalFee ?? 0;
  const reference = withdrawal.id;

  const copyAccountNumber = async () => {
    try {
      await navigator.clipboard.writeText(DEMO_PAYMENT.accountNumber);
      setCopied(true);
      notifySuccess("Account number copied to clipboard.", "Copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      notifyError(err, "Couldn't copy account number");
    }
  };

  const handleConfirm = async () => {
    if (!gateSatisfied) return;
    try {
      await confirm.mutateAsync({
        id: withdrawal.id,
        payload: confirmTwoFactorEnabled
          ? { otp: authValue.otp }
          : undefined,
      });
      goToStep(4);
    } catch (err) {
      const sec = extractSecurityError(err);
      if (sec?.code) {
        setAuthError(sec);
        return;
      }
      // Concurrency loser: confirm-payment runs ledger.hold which can fail
      // when another caller already split the receipt. The BE surfaces
      // this as the stable `INSUFFICIENT_AVAILABLE_QUANTITY` code (with
      // `available` + `unit` on the body). The row stays at
      // PENDING_PAYMENT so the client/WM can cancel and re-file against
      // the fresh balance.
      const wErr = extractWithdrawalError(err);
      if (wErr?.code === WITHDRAWAL_ERR.INSUFFICIENT_AVAILABLE_QUANTITY) {
        const available = wErr.available ?? 0;
        const unit = wErr.unit ?? "";
        notifyError(
          new Error(
            `Only ${available}${unit ? ` ${unit}` : ""} are available against this receipt right now — someone else completed a withdrawal while you were paying. Cancel this request and start a new one against the current balance.`
          ),
          "Receipt no longer available"
        );
        return;
      }
      // Anything else falls through to the hook's default toast.
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-[720px]">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold tracking-tight text-[#101828]">
          {isOnBehalf ? "Collect payment" : "Payment"}
        </h2>
        <p className="text-sm text-[#667085]">
          {isOnBehalf ? (
            <>
              Collect{" "}
              <span className="font-semibold text-[#101828] tabular-nums">
                ₦{formatCurrency(amount)}
              </span>{" "}
              from the client at the desk (cash or transfer), then confirm
              below.
            </>
          ) : (
            <>
              Please make a transfer of{" "}
              <span className="font-semibold text-[#101828] tabular-nums">
                ₦{formatCurrency(amount)}
              </span>{" "}
              to the account below and confirm.
            </>
          )}
        </p>
      </div>

      {/* Payment rail card — client flow only. The WM on-behalf flow takes
          payment at the warehouse desk; we don't surface bank details to
          avoid implying a transfer destination that isn't real for them. */}
      {!isOnBehalf && (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden bg-white border border-gray-100 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-60"
        />

        {/* Bank header strip */}
        <div className="flex items-center gap-3 p-5 border-b border-gray-100 bg-gradient-to-r from-white via-[#FAFAFC] to-[#F4F3FF]/40">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#EEF2FF] to-[#F4F3FF] ring-1 ring-inset ring-[#E0DDFF]">
            <Bank size={18} color="#3850d9" variant="Bold" />
          </span>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
              Bank
            </span>
            <span className="text-sm font-bold text-[#101828] tracking-tight">
              {DEMO_PAYMENT.bankName}
            </span>
          </div>
        </div>

        {/* Account number — visual focus */}
        <div className="relative overflow-hidden p-5 text-white"
          style={{
            backgroundImage:
              "radial-gradient(at 12% 28%, rgba(123,76,255,0.55) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.55) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
          }}
        >
          <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-[#7a4cff]/30 blur-3xl" />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />

          <div className="relative flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/70">
                Account number
              </span>
              <span className="text-3xl font-bold tabular-nums tracking-wider bg-gradient-to-r from-white to-emerald-200 bg-clip-text text-transparent">
                {DEMO_PAYMENT.accountNumber}
              </span>
            </div>
            <Button
              variant="primary"
              onClick={copyAccountNumber}
              classNames={{
                root: "!rounded-lg !bg-white hover:!bg-white/95 !text-sm !shadow-[0_6px_18px_-6px_rgba(0,0,0,0.35)]",
                label: "!text-[#3850d9] !font-bold",
              }}
              leftSection={
                copied ? (
                  <TickCircle size={16} color="#067647" variant="Bold" />
                ) : (
                  <Copy size={16} color="#3850d9" />
                )
              }
            >
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>

        {/* Other details */}
        <div className="flex flex-col px-5 py-1">
          <Detail label="Account name" value={DEMO_PAYMENT.accountName} />
          <Detail
            label="Amount"
            value={
              <span className="tabular-nums text-[#3850d9]">
                ₦{formatCurrency(amount)}
              </span>
            }
          />
          <Detail
            label="Reference"
            value={
              <span className="text-xs font-mono text-[#101828] break-all">
                {reference}
              </span>
            }
          />
        </div>
      </motion.div>
      )}

      {/* WM on-behalf — collection summary instead of bank rail. */}
      {isOnBehalf && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden bg-white border border-gray-100 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
        >
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-60"
          />

          <div className="flex items-center gap-3 p-5 border-b border-gray-100 bg-gradient-to-r from-white via-[#FAFAFC] to-[#F4F3FF]/40">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#EEF2FF] to-[#F4F3FF] ring-1 ring-inset ring-[#E0DDFF]">
              <MoneyRecive size={18} color="#3850d9" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
                Collected at desk
              </span>
              <span className="text-sm font-bold text-[#101828] tracking-tight">
                Cash or transfer accepted on-site
              </span>
            </div>
          </div>

          <div className="flex flex-col px-5 py-1">
            <Detail
              label="Amount to collect"
              value={
                <span className="tabular-nums text-[#3850d9]">
                  ₦{formatCurrency(amount)}
                </span>
              }
            />
            <Detail
              label="Reference"
              value={
                <span className="text-xs font-mono text-[#101828] break-all">
                  {reference}
                </span>
              }
            />
          </div>
        </motion.div>
      )}

      {/* Confirm card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.4,
          ease: [0.22, 1, 0.36, 1],
          delay: 0.08,
        }}
        className="relative overflow-hidden bg-gradient-to-br from-[#ECFDF3] via-white to-[#F0FFF6] border border-[#A4E4C3]/60 rounded-2xl p-5 flex flex-col gap-3"
      >
        <div className="pointer-events-none absolute -top-8 -right-8 w-32 h-32 rounded-full bg-[#12B76A]/15 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white border border-[#A4E4C3] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <ShieldTick size={18} color="#067647" variant="Bold" />
          </span>
          <div className="flex flex-col gap-0.5">
            <h3 className="text-base font-bold tracking-tight text-[#101828]">
              {isOnBehalf ? "Confirm payment received" : "Confirm payment"}
            </h3>
            <p className="text-xs text-[#475467] leading-relaxed">
              {isOnBehalf
                ? "Once the client has paid you (cash or transfer), click below to mark the request as paid. It'll move to the tenant admin for approval."
                : "Once you've completed the bank transfer, click the button below so we can verify and finalise your withdrawal."}
            </p>
          </div>
        </div>

        {confirmTwoFactorEnabled && (
          <TransactionAuthGate
            enabled
            mode="wm-on-behalf"
            purpose="WITHDRAWAL"
            onBehalfClientId={onBehalfClientId}
            value={authValue}
            onChange={handleAuthChange}
            serverError={authError}
          />
        )}

        <Button
          variant="primary"
          loading={confirm.isPending}
          onClick={handleConfirm}
          disabled={!gateSatisfied || confirm.isPending}
          leftSection={<TickCircle size={16} color="#fff" variant="Bold" />}
          classNames={{
            root: "!rounded-lg !bg-gradient-to-br !from-[#12B76A] !to-[#039855] hover:!opacity-95 w-fit !text-white !shadow-[0_6px_18px_-6px_rgba(18,183,106,0.5)] !border-0 !mt-1 disabled:!opacity-50",
          }}
        >
          {isOnBehalf ? "Payment received" : "Yes, I have made payment"}
        </Button>
      </motion.div>

      <div className="flex items-center justify-start">
        <Button
          variant="outline"
          onClick={back}
          disabled={confirm.isPending}
          classNames={{ root: "!rounded-lg !border-[#D0D5DD] !px-6" }}
        >
          Back
        </Button>
      </div>
    </div>
  );
};
