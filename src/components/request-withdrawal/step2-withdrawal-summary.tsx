"use client";

import { useRef, useState } from "react";
import { Printer } from "iconsax-reactjs";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { gray } from "../ui/tokens";
import { formatDate, formatQty, formatQtyUnit } from "../../lib/format";
import { Notice, StepCard, StepFooter, StepHeading } from "./wizard-ui";
import { useWithdrawal } from "./withdrawal-context";
import { useCreateWithdrawal } from "../../hooks/withdrawals/use-create-withdrawal";
import { useCancelPendingWithdrawal } from "../../hooks/withdrawals/use-cancel-pending-withdrawal";
import { useAuth } from "../../contexts/auth-context";
import {
  TransactionAuthGate,
  TransactionAuthValue,
  clearStaleAuth,
  forgetSentCode,
} from "../shared/transaction-auth-gate";
import { SecurityErrorBody } from "../../api/types/security";
import { extractSecurityError } from "../../lib/security-error";
import {
  PendingWithdrawalExisting,
  WITHDRAWAL_ERR,
  extractWithdrawalError,
} from "../../lib/withdrawal-error";
import { API_ERR } from "../../api/types/common";
import { errorCode, notifyError } from "../../lib/notifications";
import {
  formatCurrency,
  formatPeriod,
  formatPolicySummary,
  formatUnit,
  toFeeLines,
} from "./fee-utils";
import { PendingWithdrawalResumeModal } from "./pending-withdrawal-resume-modal";
import { CreateWithdrawalPayload, WithdrawalRecord } from "../../api/types/withdrawals";

const Detail = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-1">
    <dt className="text-xs text-gray-500">{label}</dt>
    <dd className="text-sm font-medium text-gray-900">{value}</dd>
  </div>
);

const Group = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <section className="flex flex-col gap-3 border-t border-gray-100 pt-4 first:border-t-0 first:pt-0">
    <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
    {children}
  </section>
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

  // Who confirms. A manager filing for a client always needs the client's
  // one-time code, 2FA or not (batch 2B, AZ-08). A client filing for
  // themselves needs their PIN and a code only with 2FA on.
  const { user } = useAuth();
  const gateEnabled = isOnBehalf || Boolean(user?.twoFactorEnabled);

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
    !gateEnabled ||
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
      <StepCard>
        <p className="text-sm text-gray-500">
          This withdrawal is no longer in progress. Start again to pick a
          receipt.
        </p>
        <div>
          <Button variant="primary" onClick={() => goToStep(1)}>
            Start over
          </Button>
        </div>
      </StepCard>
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
  const quantityLabel = `${formatQty(form.quantity)}${unitLabel ? ` ${unitLabel}` : ""}`;
  const authMode = isOnBehalf ? "wm-on-behalf" : "client-self";
  // The code approved this withdrawal and is spent with it.
  const forgetCode = () =>
    forgetSentCode(authMode, "WITHDRAWAL", onBehalfClientId, form.receiptId);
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
            body { font-family: system-ui, sans-serif; padding: 24px; color: #151a17; }
            h1, h2, h3 { margin: 0 0 8px 0; }
            .muted { color: #6b756f; font-size: 12px; }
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
    // Only include the gating fields when the gate shows — sending empty
    // strings would trip the backend's format validators.
    ...(gateEnabled
      ? isOnBehalf
        ? { otp: authValue.otp }
        : { pin: authValue.pin, otp: authValue.otp }
      : {}),
  });

  // Flow codes first: they carry their own recovery UI. Only PIN/OTP codes
  // go to the gate (FE-2).
  const handleErrorAfterCreate = (err: unknown) => {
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
          `Only ${formatQtyUnit(available, unit)} is available against this receipt right now — another caller has the rest reserved. Go back to step 1 and refile against the current balance.`
        ),
        "Not enough available"
      );
      return;
    }
    if (errorCode(err) === API_ERR.RECEIPT_NOT_ACTIVE) {
      // Withdrawn, listed or pledged since it was picked; the lists refresh.
      notifyError(
        new Error(
          "It was withdrawn, listed or pledged in the meantime, so nothing was filed. Go back and pick another receipt."
        ),
        "Receipt no longer active"
      );
      return;
    }
    const sec = extractSecurityError(err);
    if (sec) {
      // Shown inline only. With the gate hidden there is nowhere inline to
      // show it, so it becomes the toast.
      if (gateEnabled) {
        setAuthError(sec);
        setAuthValue((v) => clearStaleAuth(v, sec.code));
      } else notifyError(err, "Could not create withdrawal");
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
      forgetCode();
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
      reference: existing.reference ?? undefined,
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
      forgetCode();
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
    <div className="flex flex-col gap-6">
      <StepHeading
        title="Review your withdrawal"
        description="Check the details and estimated fees before you continue to payment."
        actions={
          <Button
            variant="default"
            onClick={handlePrint}
            leftSection={<Printer size={16} color={gray[600]} />}
          >
            Print summary
          </Button>
        }
      />

      <div ref={printRef} className="flex flex-col gap-6">
        <StepCard>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-gray-500">Receipt</span>
            <span className="text-base font-semibold text-gray-900 tabular-nums">
              {details.receiptNumber}
            </span>
          </div>

          <Group title="Commodity">
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Detail label="Type" value={details.commodity} />
              <Detail
                label="Quantity"
                value={
                  <span className="tabular-nums">
                    {formatQty(form.quantity)}
                    {unitLabel ? ` ${unitLabel}` : ""}
                  </span>
                }
              />
              <Detail label="Grade" value={details.grade ?? "—"} />
            </dl>
          </Group>

          <Group title="Storage">
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Detail
                label="Warehouse"
                value={details.warehouseLocation ?? "—"}
              />
              <Detail
                label="Deposited"
                value={formatDate(details.dateOfDeposit)}
              />
              <Detail label="Expires" value={formatDate(details.expiryDate)} />
            </dl>
          </Group>

          <Group title="Withdrawal">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Detail label="Planned date" value={formatDate(form.plannedDate)} />
              <div className="sm:col-span-2">
                <Detail label="Reason" value={form.reason} />
              </div>
            </dl>
          </Group>
        </StepCard>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
          <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-gray-900">Fees</h3>
              <StatusBadge
                tone="neutral"
                label={`Through ${formatDate(form.plannedDate)}`}
              />
            </div>
            <span className="text-xs text-gray-500">Amount (NGN)</span>
          </div>

          <div className="flex flex-col px-5 py-1">
            {lines.length === 0 ? (
              <p className="row py-3 text-sm text-gray-500">
                No breakdown was returned. The total below is the full fee.
              </p>
            ) : (
              lines.map((line, idx) => (
                <div
                  key={`${line.label}-${idx}`}
                  className="row flex items-center justify-between gap-4 border-b border-gray-100 py-3 last:border-0"
                >
                  <span className="text-sm text-gray-600">{line.label}</span>
                  <span className="text-sm font-medium text-gray-900 tabular-nums">
                    {formatCurrency(line.amount)}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Fee provenance: which policy drove these numbers, over what period. */}
          {(policySummary || periodSummary) && (
            <div className="flex flex-col gap-1 px-5 pb-4">
              {policySummary && (
                <p className="muted text-xs text-gray-500">
                  <span className="font-medium text-gray-700">Policy:</span>{" "}
                  {policySummary}.
                </p>
              )}
              {periodSummary && (
                <p className="muted text-xs text-gray-500">
                  <span className="font-medium text-gray-700">Period:</span>{" "}
                  {periodSummary}.
                </p>
              )}
            </div>
          )}

          <div className="total flex flex-col gap-1 border-t border-gray-200 bg-gray-50 px-5 py-4">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-gray-900">
                Total to pay
              </span>
              <span className="text-xl font-semibold text-gray-900 tabular-nums">
                ₦{formatCurrency(total)}
              </span>
            </div>
            <p className="muted text-xs text-gray-500">
              Fixed once payment is confirmed. It covers storage through the
              planned date.
            </p>
          </div>
        </div>
      </div>

      <TransactionAuthGate
        enabled={gateEnabled}
        mode={authMode}
        purpose="WITHDRAWAL"
        onBehalfClientId={onBehalfClientId}
        resourceId={form.receiptId}
        terms={
          isOnBehalf
            ? { quantity: Number(form.quantity), label: quantityLabel }
            : null
        }
        value={authValue}
        onChange={handleAuthChange}
        serverError={authError}
      />

      <Notice tone="warning" title={`Collect by ${formatDate(form.plannedDate)}`}>
        The fee covers storage through the planned date. If the goods are
        collected later, a late fee applies: the extra storage
        {typeof policy?.latePenaltyPct === "number" && policy.latePenaltyPct > 0
          ? `, plus a ${policy.latePenaltyPct}% late penalty`
          : ""}
        .
      </Notice>

      <StepFooter
        back={
          <Button
            variant="default"
            size="md"
            onClick={back}
            disabled={create.isPending}
          >
            Back
          </Button>
        }
        primary={
          <Button
            variant="primary"
            size="md"
            loading={create.isPending}
            onClick={handleContinue}
            disabled={!gateSatisfied}
          >
            {/* Wording reflects whether the row already exists (back-then-
                forward) vs. the first create. */}
            {withdrawal?.id
              ? isOnBehalf
                ? "Resume: collect payment"
                : "Resume payment"
              : isOnBehalf
                ? "Continue to collect payment"
                : "Continue to payment"}
          </Button>
        }
      />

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
