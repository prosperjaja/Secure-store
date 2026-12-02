"use client";

import { useState } from "react";
import { Bank, Copy, TickCircle } from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { useWithdrawal } from "./withdrawal-context";
import { useConfirmWithdrawalPayment } from "../../hooks/withdrawals/use-confirm-withdrawal-payment";
import { useWithdrawalDetail } from "../../hooks/withdrawals/use-withdrawal-detail";
import { WithdrawalPaymentDestination } from "../../api/types/withdrawals";
import { groupAccountNumber } from "../../api/types/payment-settings";
import { isStaleRecordError } from "../../lib/conflicts";
import {
  WITHDRAWAL_ERR,
  extractWithdrawalError,
} from "../../lib/withdrawal-error";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { formatDate, formatQtyUnit } from "../../lib/format";
import { formatCurrency } from "./fee-utils";
import { StepCard, StepFooter, StepHeading } from "./wizard-ui";
import { brand, gray, semantic } from "../ui/tokens";

/** Copy to the clipboard with a short "Copied" state on the button. */
const useCopy = () => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (key: string, value: string, what: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      notifySuccess(`${what} copied to the clipboard.`, "Copied");
      window.setTimeout(
        () => setCopiedKey((k) => (k === key ? null : k)),
        2000
      );
    } catch (err) {
      notifyError(err, `Couldn't copy the ${what.toLowerCase()}`);
    }
  };
  return { copiedKey, copy };
};

const CopyButton = ({
  copied,
  onClick,
  label,
}: {
  copied: boolean;
  onClick: () => void;
  label: string;
}) => (
  <Button
    variant="default"
    size="xs"
    onClick={onClick}
    aria-label={label}
    leftSection={
      copied ? (
        <TickCircle size={14} color={semantic.success[700]} variant="Bold" />
      ) : (
        <Copy size={14} color={gray[600]} />
      )
    }
  >
    {copied ? "Copied" : "Copy"}
  </Button>
);

/** One label/value line, with an optional action on the right. */
const Line = ({
  label,
  value,
  action,
}: {
  label: string;
  value: React.ReactNode;
  action?: React.ReactNode;
}) => (
  <div className="flex items-center justify-between gap-4 border-b border-gray-100 py-3 last:border-0">
    <dt className="shrink-0 text-sm text-gray-500">{label}</dt>
    <dd className="flex min-w-0 items-center justify-end gap-3 text-right text-sm font-medium text-gray-900">
      <span className="min-w-0 break-words">{value}</span>
      {action}
    </dd>
  </div>
);

/** The account to pay into, set by the organisation (FEAT-02). */
const DestinationCard = ({
  destination,
  amountText,
  amount,
  reference,
  collecting,
}: {
  destination: WithdrawalPaymentDestination;
  amountText: React.ReactNode;
  amount: number;
  reference: string;
  collecting: boolean;
}) => {
  const { copiedKey, copy } = useCopy();
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
      <div className="flex items-start gap-3 border-b border-gray-100 bg-brand-25 p-5">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50">
          <Bank size={20} color={brand[700]} variant="Bold" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-xs font-medium uppercase tracking-wide text-brand-700">
            {collecting ? "The warehouse's account" : "Pay into"}
          </span>
          <span className="text-base font-semibold text-gray-900">
            {destination.bankName}
          </span>
          <span className="text-sm text-gray-600">{destination.accountName}</span>
        </div>
      </div>
      <dl className="flex flex-col px-5 py-1">
        <Line
          label="Account number"
          value={
            <span className="text-base font-semibold tracking-wide tabular-nums">
              {groupAccountNumber(destination.accountNumber)}
            </span>
          }
          action={
            <CopyButton
              copied={copiedKey === "account"}
              label="Copy account number"
              onClick={() =>
                copy("account", destination.accountNumber, "Account number")
              }
            />
          }
        />
        <Line
          label="Amount"
          value={amountText}
          action={
            <CopyButton
              copied={copiedKey === "amount"}
              label="Copy amount"
              onClick={() => copy("amount", amount.toFixed(2), "Amount")}
            />
          }
        />
        <Line
          label="Reference"
          value={<span className="tabular-nums">{reference}</span>}
          action={
            <CopyButton
              copied={copiedKey === "reference"}
              label="Copy reference"
              onClick={() => copy("reference", reference, "Reference")}
            />
          }
        />
      </dl>
      {destination.instructions && (
        <p className="border-t border-gray-100 bg-gray-50 px-5 py-3 text-sm text-gray-600">
          {destination.instructions}
        </p>
      )}
    </div>
  );
};

/** No account set by the organisation: the client quotes the reference on
 *  their warehouse's usual payment details. */
const ReferenceOnlyCard = ({
  amountText,
  reference,
}: {
  amountText: React.ReactNode;
  reference: string;
}) => {
  const { copiedKey, copy } = useCopy();
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
      <div className="flex flex-col gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-xs text-gray-500">Payment reference</span>
          <span className="break-all text-lg font-semibold text-gray-900 tabular-nums">
            {reference}
          </span>
        </div>
        <CopyButton
          copied={copiedKey === "reference"}
          label="Copy reference"
          onClick={() => copy("reference", reference, "Reference")}
        />
      </div>
      <dl className="flex flex-col px-5 py-1">
        <Line label="Amount" value={amountText} />
        <Line
          label="Pay to"
          value={
            <span className="text-sm font-normal text-gray-700">
              Your warehouse&apos;s official payment details
            </span>
          }
        />
      </dl>
    </div>
  );
};

export const Step3Payment = () => {
  const { withdrawal, calculation, back, goToStep, onBehalfClientId, reset } =
    useWithdrawal();
  const confirm = useConfirmWithdrawalPayment();
  const isOnBehalf = Boolean(onBehalfClientId);

  // The create response says where to pay. A resumed withdrawal (step 2's
  // "Resume") doesn't carry it, so read the withdrawal itself.
  const needsDetail = Boolean(withdrawal) && withdrawal?.paymentDestination === undefined;
  const detail = useWithdrawalDetail(withdrawal?.id, needsDetail);

  if (!withdrawal) {
    return (
      <StepCard>
        <p className="text-sm text-gray-500">
          There&apos;s no withdrawal in progress. Start again to pick a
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

  const destination =
    withdrawal.paymentDestination !== undefined
      ? withdrawal.paymentDestination
      : (detail.data?.paymentDestination ?? null);
  const amount =
    withdrawal.fee ??
    withdrawal.totalFee ??
    detail.data?.totalFee ??
    calculation?.totalFee ??
    0;
  const reference =
    withdrawal.reference ?? detail.data?.reference ?? withdrawal.id;
  const plannedDate = withdrawal.plannedDate ?? detail.data?.plannedDate;

  const handleConfirm = async () => {
    try {
      await confirm.mutateAsync({ id: withdrawal.id });
      goToStep(4);
    } catch (err) {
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
            `Only ${formatQtyUnit(available, unit)} is available against this receipt right now — someone else completed a withdrawal while you were paying. Cancel this request and start a new one against the current balance.`
          ),
          "Receipt no longer available"
        );
        return;
      }
      notifyError(err, "Could not confirm payment");
      // Already confirmed, rejected or expired (WITHDRAWAL_NOT_PENDING_PAYMENT):
      // this request can't be paid any more, so start the wizard afresh.
      if (isStaleRecordError(err)) reset();
    }
  };

  const amountText = (
    <span className="font-semibold text-gray-900 tabular-nums">
      ₦{formatCurrency(amount)}
    </span>
  );

  return (
    <div className="flex flex-col gap-6">
      <StepHeading
        title={isOnBehalf ? "Collect payment" : "Pay the withdrawal fee"}
        description={
          isOnBehalf ? (
            <>
              Collect {amountText} from the client at the desk, in cash or by
              transfer, then confirm below.
            </>
          ) : destination ? (
            <>
              Transfer {amountText} to the account below, quoting the
              reference. Then confirm.
            </>
          ) : (
            <>
              Pay {amountText} to your warehouse using the payment details
              they issued you, quoting the reference below. Then confirm.
            </>
          )
        }
      />

      {destination ? (
        <DestinationCard
          destination={destination}
          amountText={amountText}
          amount={amount}
          reference={reference}
          collecting={isOnBehalf}
        />
      ) : isOnBehalf ? (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
          <div className="flex flex-col gap-0.5 border-b border-gray-100 p-5">
            <span className="text-sm font-semibold text-gray-900">
              Collected at the desk
            </span>
            <span className="text-sm text-gray-500">
              Cash or transfer, received on site
            </span>
          </div>
          <dl className="flex flex-col px-5 py-1">
            <Line label="Amount to collect" value={amountText} />
            <Line
              label="Reference"
              value={<span className="tabular-nums">{reference}</span>}
            />
          </dl>
        </div>
      ) : (
        <ReferenceOnlyCard amountText={amountText} reference={reference} />
      )}

      <StepCard>
        <div className="flex flex-col gap-1">
          <h3 className="text-base font-semibold text-gray-900">
            {isOnBehalf ? "Confirm payment received" : "Confirm your payment"}
          </h3>
          <p className="text-sm text-gray-500">
            {isOnBehalf
              ? "Once the client has paid, mark the request as paid. It then goes to the tenant admin for approval."
              : "Once you've paid, confirm it here. Your warehouse's tenant admin verifies the payment before the withdrawal is approved."}
            {plannedDate
              ? ` The fee covers storage through ${formatDate(plannedDate)}; collecting later adds a late fee.`
              : ""}
          </p>
        </div>
      </StepCard>

      <StepFooter
        back={
          <Button
            variant="default"
            size="md"
            onClick={back}
            disabled={confirm.isPending}
          >
            Back
          </Button>
        }
        primary={
          <Button
            variant="primary"
            size="md"
            loading={confirm.isPending}
            onClick={handleConfirm}
          >
            {isOnBehalf ? "Payment received" : "I've made the payment"}
          </Button>
        }
      />
    </div>
  );
};
