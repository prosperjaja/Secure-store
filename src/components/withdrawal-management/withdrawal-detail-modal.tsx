"use client";

import { useState } from "react";
import { Skeleton, Textarea } from "@mantine/core";
import clsx from "clsx";
import { Box, CloseCircle, Edit2 } from "iconsax-reactjs";

import { useWmWithdrawalDetail } from "../../hooks/wm/use-wm-withdrawal-detail";
import { useWmDispatchWithdrawal } from "../../hooks/wm/use-wm-dispatch-withdrawal";
import { useWithdrawalFeeQuote } from "../../hooks/withdrawals/use-withdrawal-fee-quote";
import { useEditWithdrawal } from "../../hooks/withdrawals/use-edit-withdrawal";
import { useCancelPendingWithdrawal } from "../../hooks/withdrawals/use-cancel-pending-withdrawal";
import {
  WmLedgerEntry,
  WmReceiptNode,
  WmWithdrawalDetail,
  WmWithdrawalDetailView,
} from "../../api/types/wm";
import { WithdrawalFeeQuoteResponse } from "../../api/types/withdrawals";
import { Button } from "../ui/mantine/button";
import { EmptyState } from "../shared/empty-state";
import { DrawerShell } from "../shared/collateral-ui";
import { useDrawerContext } from "../providers/drawer-provider";
import { useDetailDrawer } from "../../hooks/use-detail-drawer";
import { EditWithdrawalModal } from "../shared/edit-withdrawal-modal";
import { evaluateWithdrawalEdit } from "../../lib/edit-permissions";
import { StatusBadge } from "../ui/status-badge";
import { brand, gray, semantic } from "../ui/tokens";
import {
  formatDateTime,
  formatEndDay,
  formatQty,
  formatQtyUnit,
} from "../../lib/format";

interface Props {
  withdrawalId: string | null;
  onClose: () => void;
}

const STATUS_LABEL_OVERRIDES: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PAID_PENDING_APPROVAL: "Paid · pending approval",
};

const prettyStatus = (raw?: string | null) => {
  const upper = (raw ?? "").toUpperCase();
  if (STATUS_LABEL_OVERRIDES[upper]) return STATUS_LABEL_OVERRIDES[upper];
  return (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());
};

const fmtDate = formatDateTime;

const StatusPill = ({ status }: { status?: string | null }) => (
  <StatusBadge status={status} />
);

const Field = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex flex-col gap-1">
    <span className="text-xs text-gray-500">{label}</span>
    <span className="text-sm font-medium text-gray-900">{value}</span>
  </div>
);

const qtyText = (q?: number | string | null, unit?: string | null) =>
  q == null ? "—" : formatQtyUnit(q, unit);

const NodeRow = ({ node }: { node: WmReceiptNode }) => (
  <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 bg-white px-3 py-2">
    <div className="flex flex-col">
      <span className="text-sm font-semibold text-gray-900">
        {node.receiptNumber ?? node.receiptCode ?? node.id ?? "—"}
      </span>
      <span className="text-xs text-gray-500">
        {[node.commodity ?? node.commodityName, qtyText(node.quantity, node.unit)]
          .filter((v) => v && v !== "—")
          .join(" · ") || "—"}
      </span>
    </div>
    <StatusPill status={node.status ?? node.group} />
  </div>
);

const isApproved = (status?: string | null) =>
  (status ?? "").toUpperCase() === "APPROVED";

const currencySymbol = (code?: string | null) => {
  switch ((code ?? "NGN").toUpperCase()) {
    case "USD":
      return "$";
    case "EUR":
      return "€";
    case "GBP":
      return "£";
    default:
      return "₦";
  }
};

const fmtMoney = (amount?: number, currency?: string | null): string => {
  if (typeof amount !== "number") return "—";
  return `${currencySymbol(currency)}${amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const FeeQuotePanel = ({
  quote,
  loading,
}: {
  quote: WithdrawalFeeQuoteResponse | undefined;
  loading: boolean;
}) => {
  if (loading) {
    return (
      <div className="rounded-xl border border-gray-100 bg-white p-4 flex flex-col gap-2">
        <Skeleton height={14} width={140} />
        <Skeleton height={48} radius="md" />
      </div>
    );
  }
  if (!quote) return null;

  const currency = quote.policy?.currency ?? "NGN";
  const row = quote.currentlyOnRow;
  const paid = row?.paidAmount ?? row?.totalFee;
  // The fee was locked at payment; dispatching after the paid-for period
  // adds the extra storage plus the policy's late penalty (FEE-02).
  const lateFee = quote.projectedAtNow?.lateFee ?? quote.delta ?? 0;
  const late = lateFee > 0;
  const through = quote.feeLockedThrough;
  const penalty = quote.policy?.latePenaltyPct;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-gray-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-gray-900">
          Fees at dispatch
        </span>
        {through && (
          <span className="text-xs text-gray-500">
            Paid through {formatEndDay(through)}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col">
          <span className="text-xs text-gray-500">Paid by the client</span>
          <span className="text-lg font-semibold text-gray-900 tabular-nums">
            {fmtMoney(paid ?? undefined, currency)}
          </span>
          {typeof row?.storageFee === "number" && (
            <span className="text-xs text-gray-500 tabular-nums">
              Storage {fmtMoney(row.storageFee, currency)}
              {typeof row.handlingFee === "number"
                ? ` · Handling ${fmtMoney(row.handlingFee, currency)}`
                : ""}
            </span>
          )}
        </div>
        <div className="flex flex-col">
          <span
            className={clsx(
              "text-xs font-medium",
              late ? "text-warning-700" : "text-brand-700"
            )}
          >
            Late fee if dispatched now
          </span>
          <span
            className={clsx(
              "text-lg font-semibold tabular-nums",
              late ? "text-warning-700" : "text-gray-900"
            )}
          >
            {late ? fmtMoney(lateFee, currency) : "None"}
          </span>
          <span className="text-xs text-gray-500">
            {late
              ? `The extra storage${
                  typeof penalty === "number" && penalty > 0
                    ? `, plus a ${penalty}% late penalty`
                    : ""
                }`
              : "Still within the paid period"}
          </span>
        </div>
      </div>
    </div>
  );
};

/** The payment record and who did what (batch 2D, AUD-01). */
const PaymentAndPeople = ({ detail }: { detail: WmWithdrawalDetail }) => {
  const currency = detail.currency as string | undefined;
  const paid = detail.paidAmount ?? null;
  const lateFee = Number(detail.lateFee ?? 0);
  const a = detail.actors ?? {};
  const people: { label: string; name?: string | null; at?: string | null }[] = [
    { label: "Filed by", name: a.createdBy?.name, at: detail.createdAt as string | undefined },
    { label: "Payment confirmed by", name: a.paymentConfirmedBy?.name, at: detail.paidAt },
    { label: "Approved by", name: a.approvedBy?.name, at: detail.approvedAt },
    { label: "Rejected by", name: a.rejectedBy?.name },
    { label: "Dispatched by", name: a.dispatchedBy?.name, at: detail.dispatchedAt },
  ].filter((p) => p.name);

  if (paid == null && people.length === 0 && !detail.rejectionReason) {
    return null;
  }

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {paid != null && (
        <div className="flex flex-col gap-2 rounded-xl border border-gray-200 p-4">
          <span className="text-sm font-semibold text-gray-900">Payment</span>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs text-gray-500">Paid</span>
            <span className="text-sm font-semibold text-gray-900 tabular-nums">
              {fmtMoney(paid, currency)}
            </span>
          </div>
          {detail.paidAt && (
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xs text-gray-500">On</span>
              <span className="text-sm text-gray-900">
                {formatDateTime(detail.paidAt)}
              </span>
            </div>
          )}
          {detail.feeLockedThrough && (
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xs text-gray-500">Covers storage through</span>
              <span className="text-sm text-gray-900">
                {formatEndDay(detail.feeLockedThrough)}
              </span>
            </div>
          )}
          {lateFee > 0 && (
            <div className="flex items-baseline justify-between gap-3 rounded-md bg-warning-50 px-2 py-1.5">
              <span className="text-xs font-medium text-warning-800">
                Late fee, collected by the warehouse
              </span>
              <span className="text-sm font-semibold text-warning-800 tabular-nums">
                {fmtMoney(lateFee, currency)}
              </span>
            </div>
          )}
        </div>
      )}
      {(people.length > 0 || detail.rejectionReason) && (
        <div className="flex flex-col gap-2 rounded-xl border border-gray-200 p-4">
          <span className="text-sm font-semibold text-gray-900">People</span>
          {people.map((p) => (
            <div key={p.label} className="flex flex-col">
              <span className="text-xs text-gray-500">{p.label}</span>
              <span className="text-sm text-gray-900">
                {p.name}
                {p.at ? (
                  <span className="text-gray-500"> · {formatDateTime(p.at)}</span>
                ) : null}
              </span>
            </div>
          ))}
          {detail.rejectionReason && (
            <div className="flex flex-col">
              <span className="text-xs text-gray-500">Rejection reason</span>
              <span className="text-sm text-gray-900">
                {detail.rejectionReason}
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

const Body = ({
  detail,
  onDispatch,
  dispatching,
  onCancelPending,
  cancelling,
  feeQuote,
  feeQuoteLoading,
}: {
  detail: WmWithdrawalDetailView;
  onDispatch: () => void;
  dispatching: boolean;
  /** Fires the PENDING_PAYMENT cancel path — only ever called when
   *  status === PENDING_PAYMENT, so the BE skips ledger work. */
  onCancelPending: (reason?: string) => void;
  cancelling: boolean;
  feeQuote?: WithdrawalFeeQuoteResponse;
  feeQuoteLoading: boolean;
}) => {
  const { lineage, ledger } = detail;
  const billed = Boolean(detail.feesBilledAt) || Boolean(detail.dispatchedAt);
  const showFeeQuote = isApproved(detail.status) && !billed;
  const lateFeeNow = feeQuote?.projectedAtNow?.lateFee ?? feeQuote?.delta ?? 0;

  // Cancel asks first, with an optional reason for the client.
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  // So does dispatch: the goods leave, and it can't be undone (R-34).
  const [confirmingDispatch, setConfirmingDispatch] = useState(false);
  const dispatchSummary = [
    qtyText(detail.quantity, detail.unit),
    detail.commodity && `of ${detail.commodity.toLowerCase()}`,
    detail.clientName && `to ${detail.clientName}`,
  ]
    .filter((part) => part && part !== "—")
    .join(" ");
  const [cancelReason, setCancelReason] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const editWithdrawal = useEditWithdrawal();
  const editDecision = evaluateWithdrawalEdit({
    status: detail.status,
    role: "WM",
  });

  return (
    <div className="flex flex-col gap-4">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50">
            <Box size={18} color={brand[700]} />
          </span>
          <div className="flex flex-col">
            <span className="text-xs text-gray-500">Withdrawal</span>
            <span className="text-base font-semibold tracking-tight text-gray-900 tabular-nums">
              {detail.reference ?? "—"}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill status={detail.status} />
          {editDecision.canEdit && (
            <Button
              variant="default"
              size="sm"
              onClick={() => setEditOpen(true)}
              leftSection={<Edit2 size={14} color={gray[600]} />}
            >
              Edit
            </Button>
          )}
        </div>
      </div>

      <EditWithdrawalModal
        opened={editOpen}
        onClose={() => setEditOpen(false)}
        withdrawal={{
          id: detail.id,
          reference: detail.reference ?? null,
          status: detail.status,
          reason: detail.reason ?? null,
          plannedDate: detail.plannedDate ?? null,
        }}
        role="WM"
        isSubmitting={editWithdrawal.isPending}
        onSubmit={(payload) => {
          if (!detail.id) return;
          editWithdrawal.mutate(
            { id: detail.id, payload },
            { onSuccess: () => setEditOpen(false) }
          );
        }}
      />

      {/* Details grid */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 p-4 sm:grid-cols-2">
        {detail.receiptNumber && (
          <Field label="Receipt" value={detail.receiptNumber} />
        )}
        {detail.clientName && (
          <Field label="Client" value={detail.clientName} />
        )}
        {detail.commodity && (
          <Field label="Commodity" value={detail.commodity} />
        )}
        <Field
          label="Quantity"
          value={qtyText(detail.quantity, detail.unit)}
        />
        {detail.grade != null && (
          <Field label="Grade" value={String(detail.grade)} />
        )}
        {detail.createdAt && (
          <Field label="Request date" value={fmtDate(detail.createdAt)} />
        )}
      </div>

      <PaymentAndPeople detail={detail} />

      {/* Receipt lineage */}
      {lineage.length > 0 && (
        <section className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold text-gray-900">
            Receipt lineage
          </h4>
          <div className="flex flex-col gap-2">
            {lineage.map((n, i) => (
              <NodeRow key={n.id ?? i} node={n} />
            ))}
          </div>
        </section>
      )}

      {/* Ledger trail */}
      {ledger.length > 0 && (
        <section className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold text-gray-900">
            Ledger trail
          </h4>
          <ol className="relative ml-2 border-l border-gray-200 pl-4">
            {ledger.map((e: WmLedgerEntry, i) => (
              <li key={e.id ?? i} className="mb-4 last:mb-0">
                <span className="absolute -left-[5px] mt-1 h-2 w-2 rounded-full bg-brand-600" />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-gray-900">
                    {prettyStatus(
                      e.eventType ??
                        e.txnType ??
                        e.action ??
                        e.type ??
                        e.status ??
                        "Event"
                    )}
                  </span>
                  <span className="text-xs text-gray-500">
                    {fmtDate(e.occurredAt ?? e.createdAt ?? e.timestamp)}
                  </span>
                </div>
                {(e.description ?? e.message) && (
                  <p className="mt-0.5 text-xs text-gray-500">
                    {e.description ?? e.message}
                  </p>
                )}
                {e.quantity != null && (
                  <p className="mt-0.5 text-xs text-gray-500 tabular-nums">
                    Quantity: {formatQty(e.quantity)}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Before dispatch: what was paid, and any late fee dispatching now
          would add. */}
      {showFeeQuote && (
        <FeeQuotePanel quote={feeQuote} loading={feeQuoteLoading} />
      )}

      {/* Dispatch — only once tenant admin has approved and it isn't yet billed */}
      {isApproved(detail.status) &&
        !billed &&
        (confirmingDispatch ? (
          <div className="flex flex-col gap-3 border-t border-gray-100 pt-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-gray-900">
                {dispatchSummary
                  ? `Dispatch ${dispatchSummary}?`
                  : "Dispatch this withdrawal?"}
              </span>
              <span className="text-sm text-gray-500">
                The goods leave the warehouse and the receipt is used up. This
                can&apos;t be undone.
                {lateFeeNow > 0 &&
                  ` A late fee of ${fmtMoney(lateFeeNow, feeQuote?.policy?.currency)} is recorded for the client.`}
              </span>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="default"
                onClick={() => setConfirmingDispatch(false)}
                disabled={dispatching}
              >
                Not yet
              </Button>
              <Button
                variant="primary"
                onClick={onDispatch}
                loading={dispatching}
              >
                Dispatch now
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2 border-t border-gray-100 pt-4">
            <Button
              variant="primary"
              onClick={() => setConfirmingDispatch(true)}
            >
              Dispatch
            </Button>
            <p className="text-xs text-gray-500">
              {lateFeeNow > 0
                ? `Dispatching now records a late fee of ${fmtMoney(lateFeeNow, feeQuote?.policy?.currency)}. It doesn't hold up the dispatch: collect it from the client, who's told about it.`
                : "The fee the client paid covers storage to today, so dispatching now adds nothing."}
            </p>
          </div>
        ))}

      {/* Cancel — only for PENDING_PAYMENT. The BE's reject path on this
          state is no-ledger-work (just stamps REJECTED), so the WM/owner
          can freely back out a started-but-unpaid request without
          touching the receipt. Post-confirm rows must route through the
          TA reject flow because there's a held child to release first. */}
      {(detail.status ?? "").toUpperCase() === "PENDING_PAYMENT" &&
        (confirmingCancel ? (
          <div className="flex flex-col gap-3 border-t border-gray-100 pt-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-gray-900">
                Cancel this withdrawal?
              </span>
              <span className="text-sm text-gray-500">
                It closes before payment, and the receipt is unchanged. The
                client is told, with your reason.
              </span>
            </div>
            <Textarea
              aria-label="Reason for cancelling"
              placeholder="Optional, e.g. the client changed their mind"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.currentTarget.value)}
              maxLength={500}
              autosize
              minRows={2}
              maxRows={4}
            />
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="default"
                onClick={() => setConfirmingCancel(false)}
                disabled={cancelling}
              >
                Keep it
              </Button>
              <Button
                variant="danger"
                onClick={() => onCancelPending(cancelReason.trim() || undefined)}
                loading={cancelling}
                leftSection={<CloseCircle size={16} color="#fff" />}
              >
                Cancel withdrawal
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2 border-t border-gray-100 pt-4">
            <Button
              variant="default"
              className="!text-danger-700"
              onClick={() => setConfirmingCancel(true)}
              leftSection={
                <CloseCircle size={16} color={semantic.danger[700]} />
              }
            >
              Cancel request
            </Button>
            <p className="text-xs text-gray-500">
              Before payment only. The receipt stays untouched.
            </p>
          </div>
        ))}
    </div>
  );
};

/** A withdrawal's details, as the shared drawer shows them. */
const WithdrawalDetailPanel = ({ withdrawalId }: { withdrawalId: string }) => {
  const { closeDrawer } = useDrawerContext();
  const { data, isLoading, isError } = useWmWithdrawalDetail(withdrawalId);
  const dispatch = useWmDispatchWithdrawal();
  const cancelPending = useCancelPendingWithdrawal();
  // Only fetch the fee quote once we know the withdrawal is approved or billed
  // — fee-quote 400s for PENDING rows, so gate on data.status.
  const status = (data?.status ?? "").toUpperCase();
  const billed = Boolean(data?.feesBilledAt);
  const quoteEnabled = status === "APPROVED" || billed;
  const feeQuote = useWithdrawalFeeQuote(quoteEnabled ? withdrawalId : null);

  return (
    <DrawerShell
      eyebrow="Withdrawal request"
      title="Withdrawal details"
      subtitle="What's being taken out, its fees, and what's next at the desk"
      icon={null}
      onClose={closeDrawer}
      closeDisabled={dispatch.isPending}
    >
      {isLoading ? (
        <div className="flex flex-col gap-3 py-2">
          <Skeleton height={72} radius="md" />
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} height={40} radius="sm" />
            ))}
          </div>
          <Skeleton height={120} radius="md" />
        </div>
      ) : isError ? (
        <EmptyState
          tone="error"
          compact
          title="Couldn't load this withdrawal"
          description="The withdrawal details failed to load."
        />
      ) : data && Object.keys(data).length > 0 ? (
        <Body
          detail={data}
          dispatching={dispatch.isPending}
          onDispatch={() => dispatch.mutate(withdrawalId)}
          cancelling={cancelPending.isPending}
          onCancelPending={(reason) => {
            cancelPending.mutate(
              { id: withdrawalId, reason },
              { onSuccess: closeDrawer }
            );
          }}
          feeQuote={feeQuote.data}
          feeQuoteLoading={feeQuote.isLoading}
        />
      ) : (
        <EmptyState
          compact
          title="Withdrawal not found"
          description="We couldn't locate this withdrawal request."
        />
      )}
    </DrawerShell>
  );
};

/** Shows a withdrawal's details in the shared drawer while `withdrawalId`
 *  is set; closing it calls `onClose`. */
export const WithdrawalDetailDrawer = ({ withdrawalId, onClose }: Props) => {
  useDetailDrawer(
    withdrawalId,
    () => ({
      title: "Withdrawal details",
      size: "lg",
      component: withdrawalId ? (
        <WithdrawalDetailPanel key={withdrawalId} withdrawalId={withdrawalId} />
      ) : null,
    }),
    onClose,
  );
  return null;
};
