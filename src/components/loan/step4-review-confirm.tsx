"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { RiBankLine } from "react-icons/ri";
import { Warning2 } from "iconsax-reactjs";
import { motion } from "framer-motion";

import { Button } from "../ui/mantine/button";
import { useLoan } from "./loan-context";
import { loanRoutes, wmRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { formatUnit } from "../request-withdrawal/fee-utils";
import { EmptyState } from "../shared/empty-state";
import { LoanRecord } from "../../api/types/loans";
import { DASHBOARD_SUMMARY_KEY } from "../../hooks/dashboard/use-dashboard-summary";
import { RECEIPT_STATS_KEY } from "../../hooks/receipts/use-receipt-stats";
import { useAuth } from "../../contexts/auth-context";
import { useWmClient } from "../../hooks/wm/use-wm-client";
import {
  TransactionAuthGate,
  TransactionAuthValue,
} from "../shared/transaction-auth-gate";
import { SecurityErrorBody } from "../../api/types/security";
import { extractSecurityError } from "../../lib/security-error";

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(value);

const Detail = ({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: React.ReactNode;
  accent?: boolean;
}) => (
  <div className="flex flex-col gap-1">
    <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
      {label}
    </span>
    <span
      className={`text-sm font-semibold ${
        accent ? "text-[#3850d9]" : "text-[#101828]"
      }`}
    >
      {value}
    </span>
  </div>
);

export const Step4ReviewConfirm = () => {
  const {
    financier,
    pledges,
    notes,
    calculations,
    setLoans,
    back,
    goToStep,
    onBehalfClientId,
  } = useLoan();

  const [submitting, setSubmitting] = useState(false);
  const queryClient = useQueryClient();

  const isOnBehalf = Boolean(onBehalfClientId);
  const { user } = useAuth();
  const wmClient = useWmClient(isOnBehalf ? (onBehalfClientId ?? null) : null);
  const targetTwoFactorEnabled = isOnBehalf
    ? Boolean(wmClient.data?.security?.twoFactorEnabled)
    : Boolean(user?.twoFactorEnabled);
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
    !targetTwoFactorEnabled ||
    (isOnBehalf
      ? authValue.otp.length === 6
      : authValue.pin.length === 4 && authValue.otp.length === 6);

  const totals = useMemo(() => {
    return pledges.reduce(
      (acc, { receipt }) => {
        const calc = calculations[receipt.id];
        if (calc) {
          acc.monthlyPayment += calc.monthlyPayment ?? 0;
          acc.totalInterest += calc.totalInterest ?? 0;
          if (typeof calc.estimatedLoanAmount === "number") {
            acc.estimatedLoanAmount =
              (acc.estimatedLoanAmount ?? 0) + calc.estimatedLoanAmount;
          }
        }
        return acc;
      },
      {
        monthlyPayment: 0,
        totalInterest: 0,
        estimatedLoanAmount: undefined as number | undefined,
      }
    );
  }, [pledges, calculations]);

  if (
    !financier ||
    pledges.length === 0 ||
    Object.keys(calculations).length === 0
  ) {
    return (
      <div className="flex flex-col gap-4 max-w-[720px]">
        <EmptyState
          title="Missing loan details"
          description="We need a financier, at least one receipt, and calculated terms before you can review."
        />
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

  const handleConfirm = async () => {
    if (!gateSatisfied) return;
    setSubmitting(true);
    try {
      const records = await Promise.all(
        pledges.map(async ({ receipt, amount }) => {
          const payload = {
            receiptId: receipt.id,
            amount: Number(amount),
            financierId: financier.id,
            notes: notes.trim() || undefined,
            // 2FA gating — same pin/otp shape as withdrawals + trades. WM
            // flow omits PIN (the WM doesn't have the client's PIN).
            ...(targetTwoFactorEnabled
              ? isOnBehalf
                ? { otp: authValue.otp }
                : { pin: authValue.pin, otp: authValue.otp }
              : {}),
          };
          const { data } = onBehalfClientId
            ? await wmRoutes.createClientLoan(onBehalfClientId, payload)
            : await loanRoutes.create(payload);
          return data.responseData as LoanRecord;
        })
      );
      setLoans(records);
      queryClient.invalidateQueries({ queryKey: DASHBOARD_SUMMARY_KEY });
      queryClient.invalidateQueries({ queryKey: RECEIPT_STATS_KEY });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
      queryClient.invalidateQueries({
        queryKey: ["loans", "pledgeable-receipts"],
      });
      notifySuccess(
        `${records.length} ${
          records.length === 1 ? "application" : "applications"
        } submitted.`,
        "Loan request sent"
      );
      goToStep(5);
    } catch (err) {
      const sec = extractSecurityError(err);
      if (sec?.code) {
        setAuthError(sec);
      } else {
        notifyError(err, "Could not submit loan application");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-[920px]">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold tracking-tight text-[#101828]">
          Review & Confirm Pledges
        </h2>
        <p className="text-sm text-[#667085]">
          Double-check the numbers before we submit{" "}
          {pledges.length === 1 ? "your loan application" : "your applications"}.
        </p>
      </div>

      {/* Financier card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden bg-white border border-gray-100 rounded-2xl p-5 flex flex-col gap-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-60"
        />

        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
            Selected Financier
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span
            className="size-12 rounded-2xl flex items-center justify-center ring-1 ring-inset ring-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]"
            style={{ background: "#DBE4F9", color: "#0F49D8" }}
          >
            <RiBankLine size={22} />
          </span>
          <div className="flex flex-col">
            <h4 className="text-base font-bold tracking-tight text-[#101828]">
              {financier.name}
            </h4>
            <p className="text-xs text-[#667085] font-medium">
              {financier.interestRate}% p.a
              {financier.tenureMinMonths && financier.tenureMaxMonths
                ? ` • ${financier.tenureMinMonths}–${financier.tenureMaxMonths} months`
                : ""}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-dashed border-gray-200">
          <Detail
            label="Interest rate"
            value={`${financier.interestRate}% p.a`}
          />
          <Detail
            label="Tenure"
            value={
              financier.tenureMinMonths && financier.tenureMaxMonths
                ? `${financier.tenureMinMonths}–${financier.tenureMaxMonths} months`
                : "—"
            }
          />
          <Detail
            label="Approval time"
            value={
              financier.approvalTimeHours
                ? `${financier.approvalTimeHours} hours`
                : "—"
            }
          />
        </div>
      </motion.div>

      {/* Pledges card */}
      <div className="bg-white border border-gray-100 rounded-2xl p-5 flex flex-col gap-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
            Pledged receipts
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-br from-[#F4F3FF] to-[#EEF2FF] text-[#3850d9] ring-1 ring-inset ring-[#E0DDFF]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#3850d9]" />
            {pledges.length}{" "}
            {pledges.length === 1 ? "receipt" : "receipts"}
          </span>
        </div>

        <motion.div
          initial="hidden"
          animate="show"
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.05 } },
          }}
          className="flex flex-col gap-3"
        >
          {pledges.map(({ receipt, amount }) => {
            const unit = formatUnit(receipt.unit);
            const calc = calculations[receipt.id];
            return (
              <motion.div
                key={receipt.id}
                variants={{
                  hidden: { opacity: 0, y: 6 },
                  show: { opacity: 1, y: 0 },
                }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="bg-gradient-to-br from-[#FBFAFF] via-white to-[#FBFAFF] border border-gray-100 rounded-xl p-4 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between pb-3 border-b border-dashed border-gray-200">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
                      Receipt ID
                    </span>
                    <span className="text-sm font-bold text-[#101828] tracking-tight">
                      {receipt.receiptNumber}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-[#ECFDF3] text-[#067647] ring-1 ring-inset ring-[#067647]/15">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#12B76A]" />
                    Eligible
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                  <Detail label="Type" value={receipt.commodity ?? "—"} />
                  <Detail
                    label="Available quantity"
                    value={
                      <span className="tabular-nums">
                        {receipt.availableQuantity.toLocaleString()}
                        {unit ? ` ${unit}` : ""}
                      </span>
                    }
                  />
                  <Detail label="Quality" value={receipt.grade ?? "—"} />
                  <Detail
                    label="Pledge amount"
                    accent
                    value={
                      <span className="tabular-nums">
                        {formatMoney(Number(amount))}
                        {unit ? ` ${unit}` : ""}
                      </span>
                    }
                  />
                  {calc && (
                    <>
                      <Detail
                        label="Monthly payment"
                        value={
                          <span className="tabular-nums">
                            ₦ {formatMoney(calc.monthlyPayment)}
                          </span>
                        }
                      />
                      <Detail
                        label="Total interest"
                        value={
                          <span className="tabular-nums">
                            ₦ {formatMoney(calc.totalInterest)}
                          </span>
                        }
                      />
                    </>
                  )}
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        {notes.trim() && (
          <div className="flex flex-col gap-1.5 pt-3 border-t border-dashed border-gray-200">
            <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
              Notes
            </span>
            <span className="text-sm text-[#475467] leading-relaxed">
              {notes}
            </span>
          </div>
        )}
      </div>

      {/* Aggregate totals — gradient hero card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        className="relative overflow-hidden rounded-2xl p-5 text-white shadow-[0_18px_44px_-20px_rgba(40,30,160,0.5)]"
        style={{
          backgroundImage:
            "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
        }}
      >
        <div className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-[#7a4cff]/30 blur-3xl" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        <div className="relative flex flex-col gap-4">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/75">
            Aggregate loan terms
          </span>

          {typeof totals.estimatedLoanAmount === "number" && (
            <div className="flex items-baseline gap-2">
              <span className="text-base text-white/80">₦</span>
              <span className="text-4xl font-bold tracking-tight tabular-nums bg-gradient-to-r from-white to-emerald-200 bg-clip-text text-transparent">
                {formatMoney(totals.estimatedLoanAmount)}
              </span>
              <span className="text-sm text-white/70">estimated total</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 pt-3 border-t border-white/15">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-white/65">
                Total monthly payment
              </span>
              <span className="text-base font-bold tabular-nums text-white">
                ₦ {formatMoney(totals.monthlyPayment)}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-white/65">
                Total interest
              </span>
              <span className="text-base font-semibold tabular-nums text-white/90">
                ₦ {formatMoney(totals.totalInterest)}
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Important notice — refined */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#FFF8E6] via-white to-[#FFFAEB] border border-[#FDB022]/40 rounded-2xl p-4 flex items-start gap-3">
        <div className="pointer-events-none absolute -top-8 -right-8 w-32 h-32 rounded-full bg-[#FDB022]/15 blur-3xl" />
        <span className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#FEDF89] flex-shrink-0 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <Warning2 size={16} color="#B54708" variant="Bold" />
        </span>
        <div className="relative flex flex-col gap-1">
          <h4 className="text-sm font-bold tracking-tight text-[#B54708]">
            Important notice
          </h4>
          <p className="text-xs text-[#93370D] leading-relaxed">
            By confirming, you authorize{" "}
            <span className="font-semibold">{financier.name}</span> to place a
            lien on each pledged warehouse receipt until the associated loan is
            repaid in full. The pledged commodities cannot be withdrawn or
            transferred during the loan period.
          </p>
        </div>
      </div>

      <TransactionAuthGate
        enabled={targetTwoFactorEnabled}
        mode={isOnBehalf ? "wm-on-behalf" : "client-self"}
        purpose="LOAN"
        onBehalfClientId={onBehalfClientId}
        value={authValue}
        onChange={handleAuthChange}
        serverError={authError}
      />

      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={back}
          disabled={submitting}
          classNames={{ root: "!rounded-lg !border-[#D0D5DD] !px-6" }}
        >
          Back
        </Button>
        <Button
          variant="primary"
          loading={submitting}
          onClick={handleConfirm}
          disabled={!gateSatisfied || submitting}
          classNames={{
            root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !px-6 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0 disabled:!opacity-50",
          }}
        >
          Confirm {pledges.length === 1 ? "pledge" : "pledges"}
        </Button>
      </div>
    </div>
  );
};
