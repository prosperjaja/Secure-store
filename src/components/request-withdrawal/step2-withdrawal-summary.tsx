"use client";

import { useRef, useState } from "react";
import { InfoCircle, Printer, ReceiptItem } from "iconsax-reactjs";
import { motion } from "framer-motion";
import { Button } from "../ui/mantine/button";
import { useWithdrawal } from "./withdrawal-context";
import { useCreateWithdrawal } from "../../hooks/withdrawals/use-create-withdrawal";
import { useCancelPendingWithdrawal } from "../../hooks/withdrawals/use-cancel-pending-withdrawal";
import { useAuth } from "../../contexts/auth-context";
import { useWmClient } from "../../hooks/wm/use-wm-client";
import {
  TransactionAuthGate,
  TransactionAuthValue,
} from "../shared/transaction-auth-gate";
import { SecurityErrorBody } from "../../api/types/security";
import { extractSecurityError } from "../../lib/security-error";
import {
  PendingWithdrawalExisting,
  WITHDRAWAL_ERR,
  extractWithdrawalError,
} from "../../lib/withdrawal-error";
import { notifyError } from "../../lib/notifications";
import {
  formatCurrency,
  formatPeriod,
  formatPolicySummary,
  formatUnit,
  toFeeLines,
} from "./fee-utils";
import { PendingWithdrawalResumeModal } from "./pending-withdrawal-resume-modal";
import { CreateWithdrawalPayload, WithdrawalRecord } from "../../api/types/withdrawals";

const formatDate = (value: string | Date | null | undefined) => {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
};

const Detail = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex flex-col gap-1">
    <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
      {label}
    </span>
    <span className="text-sm font-semibold text-[#101828]">{value}</span>
  </div>
);

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-2 py-1">
    <span className="text-[10px] font-bold text-[#475467] uppercase tracking-wider">
      {children}
    </span>
    <span className="flex-1 h-px bg-gradient-to-r from-gray-200 to-transparent" />
  </div>
);

export const Step2WithdrawalSummary = () => {
  const {
    onBehalfClientId,
    form,
    prefill,
    selectedReceipt,
    calculation,
    withdrawal,
    setWithdrawal,
    next,
    back,
    goToStep,
  } = useWithdrawal();

  const create = useCreateWithdrawal(onBehalfClientId);
  const cancelPending = useCancelPendingWithdrawal();
  const printRef = useRef<HTMLDivElement>(null);
  const isOnBehalf = Boolean(onBehalfClientId);
  // Resume-modal state. Populated when the BE returns 409 with
  // PENDING_WITHDRAWAL_EXISTS — the `existing` block contains everything
  // the modal needs to offer Resume / Cancel & start over.
  const [pendingExisting, setPendingExisting] =
    useState<PendingWithdrawalExisting | null>(null);

  // 2FA gating posture. Client-self reads from /me; WM on-behalf reads
  // from the cached client detail (the manager just came from /clients/:id,
  // so it's almost always in cache — useWmClient also covers the cold path).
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
    // Any keystroke after a server error means the user is iterating —
    // drop the inline message so it doesn't go stale.
    if (authError) setAuthError(null);
  };

  // Submit blocker — the gate's fields must be present whenever it's shown.
  const gateSatisfied =
    !targetTwoFactorEnabled ||
    (isOnBehalf
      ? authValue.otp.length === 6
      : authValue.pin.length === 4 && authValue.otp.length === 6);

  // Defensive routing — we need at least the calculation + the form values
  // the user filled in on step 1. `prefill` is intentionally absent for the
  // WM on-behalf flow (no manager-scoped prefill endpoint exists yet), so
  // we don't require it here — we fall back to the EligibleReceipt row
  // below to populate the summary card.
  const haveReceiptContext = Boolean(prefill || selectedReceipt);
  if (
    !calculation ||
    form.quantity === "" ||
    !form.plannedDate ||
    !haveReceiptContext
  ) {
    return (
      <div className="flex flex-col gap-4 max-w-[720px]">
        <p className="text-sm text-[#667085]">
          Your session has expired. Please start the withdrawal again.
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

  // Build a unified `details` view. Client-self has the rich prefill from
  // /withdrawals/receipts/:id/prefill; WM on-behalf falls back to the
  // EligibleReceipt row (no prefill endpoint scoped to managers yet).
  const details = prefill?.receiptDetails ?? {
    receiptNumber: selectedReceipt?.receiptNumber ?? "—",
    commodity: selectedReceipt?.commodity ?? "—",
    unit: selectedReceipt?.unit ?? null,
    grade: selectedReceipt?.grade,
    warehouseLocation: selectedReceipt?.warehouse,
    dateOfDeposit: undefined,
    expiryDate: undefined,
  };
  // Prefer the prefill unit — it's the receipt's canonical unit. Fall back
  // to the selected receipt row when the prefill predates the new field.
  const unitLabel = formatUnit(details.unit ?? selectedReceipt?.unit);
  const lines = toFeeLines(calculation.breakdown);
  const total = calculation.totalFee;
  const policy = calculation.breakdown?.policy ?? prefill?.policy ?? null;
  const policySummary = formatPolicySummary(policy);
  const periodSummary = formatPeriod(calculation.breakdown?.period);

  const handlePrint = () => {
    if (!printRef.current) return;
    const windowPrint = window.open("", "_blank", "width=900,height=1200");
    if (!windowPrint) return;
    windowPrint.document.write(`
      <html>
        <head>
          <title>Withdrawal summary — ${details.receiptNumber}</title>
          <style>
            body { font-family: system-ui, sans-serif; padding: 24px; color: #101828; }
            h1, h2, h3 { margin: 0 0 8px 0; }
            .muted { color: #667085; font-size: 12px; }
            .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; }
            .total { font-weight: 600; font-size: 16px; padding-top: 12px; }
            .section { margin-top: 16px; }
          </style>
        </head>
        <body>${printRef.current.innerHTML}</body>
      </html>
    `);
    windowPrint.document.close();
    windowPrint.focus();
    windowPrint.print();
    windowPrint.close();
  };

  // Build the POST body once — used by both the initial submit and the
  // "Cancel & start over" retry path inside the resume modal.
  const buildPayload = (): CreateWithdrawalPayload => ({
    receiptId: form.receiptId!,
    quantity: Number(form.quantity),
    reason: form.reason.trim(),
    plannedDate: form.plannedDate!,
    // Only include the gating fields when 2FA is on — sending empty
    // strings would trip the backend's format validators.
    ...(targetTwoFactorEnabled
      ? isOnBehalf
        ? { otp: authValue.otp }
        : { pin: authValue.pin, otp: authValue.otp }
      : {}),
  });

  const handleErrorAfterCreate = (err: unknown) => {
    const sec = extractSecurityError(err);
    if (sec?.code) {
      setAuthError(sec);
      return;
    }
    const wErr = extractWithdrawalError(err);
    if (wErr?.code === WITHDRAWAL_ERR.PENDING_WITHDRAWAL_EXISTS && wErr.existing) {
      // Open the resume modal. The user can either pick up the existing
      // PENDING_PAYMENT withdrawal or kill it and start over with the
      // new quantity / reason / planned date.
      setPendingExisting(wErr.existing);
      return;
    }
    if (wErr?.code === WITHDRAWAL_ERR.INSUFFICIENT_AVAILABLE_QUANTITY) {
      // Race-loser case. The receipt no longer has the quantity we
      // asked for — show a specific toast instead of the hook's
      // generic "Could not create withdrawal" message. The unit may
      // be missing on older payloads; fall back to the receipt's unit.
      const available = wErr.available ?? 0;
      const unit = wErr.unit ?? selectedReceipt?.unit ?? "";
      notifyError(
        new Error(
          `Only ${available}${unit ? ` ${unit}` : ""} are available against this receipt right now — another caller has the rest reserved. Go back to step 1 and refile against the current balance.`
        ),
        "Not enough available"
      );
      return;
    }
    // Anything else is already handled by the hook's onError toast.
  };

  const handleContinue = async () => {
    if (!gateSatisfied) return;

    // Wizard state ownership — if step 2 already created the withdrawal
    // (user clicked Back from step 3, then forward again), don't re-POST.
    // The BE will 409 with PENDING_WITHDRAWAL_EXISTS but burning a
    // round-trip just to land on the resume modal would be silly.
    if (withdrawal?.id) {
      next();
      return;
    }

    try {
      const record = await create.mutateAsync(buildPayload());
      setWithdrawal(record);
      next();
    } catch (err) {
      handleErrorAfterCreate(err);
    }
  };

  const handleResume = (existing: PendingWithdrawalExisting) => {
    // Hydrate the wizard's state slot with the BE's existing row so step 3
    // confirm-payment hits the right id. We don't have the full
    // WithdrawalRecord shape from the error body (no status, currency, fee
    // breakdown), but step 3 only needs `id` to call /:id/confirm-payment.
    const synthetic: WithdrawalRecord = {
      id: existing.id,
      status: "PENDING_PAYMENT",
      quantity: typeof existing.quantity === "number" ? existing.quantity : 0,
      totalFee: typeof existing.fee === "number" ? existing.fee : undefined,
      plannedDate: existing.plannedDate ?? null,
    };
    setWithdrawal(synthetic);
    setPendingExisting(null);
    next();
  };

  const handleCancelAndRetry = async (existing: PendingWithdrawalExisting) => {
    try {
      await cancelPending.mutateAsync({ id: existing.id });
      setPendingExisting(null);
      // Retry the create against the fresh balance. The receipt's now
      // unblocked, so this should succeed and land us at step 3 as
      // originally intended.
      const record = await create.mutateAsync(buildPayload());
      setWithdrawal(record);
      next();
    } catch (err) {
      handleErrorAfterCreate(err);
    }
  };

  const handleAbandon = () => {
    setPendingExisting(null);
    // Drop the user back at step 1 so they can pick a different receipt
    // (or bail entirely). The existing withdrawal stays alive on the BE.
    goToStep(1);
  };

  return (
    <div className="flex flex-col gap-6 max-w-[860px]">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold tracking-tight text-[#101828]">
            Withdrawal summary
          </h2>
          <p className="text-sm text-[#667085]">
            Confirm your details before proceeding to payment.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={handlePrint}
            leftSection={<Printer size={16} color="#344054" />}
            classNames={{
              root: "!rounded-lg !border-[#D0D5DD] !px-4 !h-10 hover:!bg-gray-50 transition-colors",
            }}
          >
            Print summary
          </Button>
        </div>
      </div>

      <div ref={printRef} className="flex flex-col gap-4">
        {/* Receipt summary card */}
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
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#EEF2FF] to-[#F4F3FF] ring-1 ring-inset ring-[#E0DDFF]">
                <ReceiptItem size={18} color="#3850d9" variant="Bold" />
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
                  Receipt ID
                </span>
                <span className="text-base font-bold text-[#101828] tracking-tight">
                  {details.receiptNumber}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <SectionLabel>Commodity information</SectionLabel>
            <div className="grid grid-cols-3 gap-4">
              <Detail label="Type" value={details.commodity} />
              <Detail
                label="Quantity"
                value={
                  <span className="tabular-nums">
                    {form.quantity}
                    {unitLabel ? ` ${unitLabel}` : ""}
                  </span>
                }
              />
              <Detail label="Quality" value={details.grade ?? "—"} />
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <SectionLabel>Storage information</SectionLabel>
            <div className="grid grid-cols-3 gap-4">
              <Detail
                label="Warehouse location"
                value={details.warehouseLocation ?? "—"}
              />
              <Detail
                label="Date deposited"
                value={formatDate(details.dateOfDeposit)}
              />
              <Detail
                label="Expiry date"
                value={formatDate(details.expiryDate)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <SectionLabel>Planned withdrawal</SectionLabel>
            <div className="grid grid-cols-2 gap-4">
              <Detail
                label="Planned date"
                value={formatDate(form.plannedDate)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <SectionLabel>Reason for withdrawal</SectionLabel>
            <p className="text-sm text-[#475467] leading-relaxed">
              {form.reason}
            </p>
          </div>
        </motion.div>

        {/* Fee breakdown — gradient totals row */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.4,
            ease: [0.22, 1, 0.36, 1],
            delay: 0.08,
          }}
          className="bg-white border border-gray-100 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden"
        >
          <div className="flex items-center justify-between p-5 border-b border-gray-100 bg-gradient-to-r from-white via-[#FAFAFC] to-[#F4F3FF]/40">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-[#475467] uppercase tracking-wider">
                Description
              </span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-[#FFFAEB] text-[#B54708] ring-1 ring-inset ring-[#FEDF89]">
                Estimated
              </span>
            </div>
            <span className="text-[10px] font-bold text-[#475467] uppercase tracking-wider">
              Amount (NGN)
            </span>
          </div>

          <div className="flex flex-col px-5 py-3">
            {lines.length === 0 ? (
              <p className="text-sm text-[#667085] py-3 row">
                No breakdown was returned — the total below reflects the full fee.
              </p>
            ) : (
              lines.map((line, idx) => (
                <div
                  key={`${line.label}-${idx}`}
                  className="flex items-center justify-between py-3 border-b border-dashed border-gray-200 last:border-0 row"
                >
                  <span className="text-sm text-[#475467] font-medium">
                    {line.label}
                  </span>
                  <span className="text-sm font-semibold text-[#101828] tabular-nums">
                    {formatCurrency(line.amount)}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Fee provenance — what policy drove these numbers and over what period. */}
          {(policySummary || periodSummary) && (
            <div className="px-5 pb-4 -mt-1 flex flex-col gap-1">
              {policySummary && (
                <p className="text-[11px] text-[#475467] leading-relaxed">
                  <span className="font-semibold text-[#344054]">Policy:</span>{" "}
                  {policySummary}.
                </p>
              )}
              {periodSummary && (
                <p className="text-[11px] text-[#475467] leading-relaxed">
                  <span className="font-semibold text-[#344054]">Period:</span>{" "}
                  {periodSummary}.
                </p>
              )}
            </div>
          )}

          <div className="relative overflow-hidden p-5 text-white total"
            style={{
              backgroundImage:
                "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
            }}
          >
            <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-[#7a4cff]/30 blur-3xl" />
            <div className="relative flex items-center justify-between">
              <span className="text-sm font-bold uppercase tracking-wider text-white/90">
                Estimated total
              </span>
              <span className="text-2xl font-bold tabular-nums bg-gradient-to-r from-white to-emerald-200 bg-clip-text text-transparent">
                {formatCurrency(total)}
              </span>
            </div>
            <p className="relative mt-1 text-[11px] text-white/65">
              Final amount is recomputed at dispatch and may differ as storage
              accrues.
            </p>
          </div>
        </motion.div>
      </div>

      <TransactionAuthGate
        enabled={targetTwoFactorEnabled}
        mode={isOnBehalf ? "wm-on-behalf" : "client-self"}
        purpose="WITHDRAWAL"
        onBehalfClientId={onBehalfClientId}
        value={authValue}
        onChange={handleAuthChange}
        serverError={authError}
      />

      {/* Warning notice */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#FFF8E6] via-white to-[#FFFAEB] border border-[#FDB022]/40 rounded-2xl p-4 flex items-start gap-3">
        <div className="pointer-events-none absolute -top-8 -right-8 w-32 h-32 rounded-full bg-[#FDB022]/15 blur-3xl" />
        <span className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#FEDF89] flex-shrink-0 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <InfoCircle size={16} color="#B54708" variant="Bold" />
        </span>
        <div className="relative flex flex-col gap-1">
          <h4 className="text-sm font-bold tracking-tight text-[#B54708]">
            Storage fees keep accruing
          </h4>
          <p className="text-xs text-[#93370D] leading-relaxed">
            Fees continue to accrue if withdrawal is not completed within 48
            hours of approval.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={back}
          disabled={create.isPending}
          classNames={{ root: "!rounded-lg !border-[#D0D5DD] !px-6" }}
        >
          Back
        </Button>
        <Button
          variant="primary"
          loading={create.isPending}
          onClick={handleContinue}
          disabled={!gateSatisfied || create.isPending}
          classNames={{
            root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !px-6 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0 disabled:!opacity-50",
          }}
        >
          {/* Wording reflects whether the row already exists (back-then-
              forward) vs. the first create. Avoids "Submit" implying a
              fresh POST when really we're just moving past the wizard
              checkpoint. */}
          {withdrawal?.id
            ? isOnBehalf
              ? "Resume — collect payment"
              : "Resume payment"
            : isOnBehalf
            ? "Continue to collect payment"
            : "Continue to payment"}
        </Button>
      </div>

      <PendingWithdrawalResumeModal
        existing={pendingExisting}
        onResume={handleResume}
        onCancelAndRetry={handleCancelAndRetry}
        onAbandon={handleAbandon}
        busy={create.isPending || cancelPending.isPending}
        unit={unitLabel || selectedReceipt?.unit || null}
      />
    </div>
  );
};
