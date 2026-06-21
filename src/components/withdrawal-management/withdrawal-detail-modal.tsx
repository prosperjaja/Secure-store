"use client";

import { useState } from "react";
import { Modal, Skeleton } from "@mantine/core";
import clsx from "clsx";
import { Box, CloseCircle, Edit2, TrendDown, TrendUp } from "iconsax-reactjs";

import { useWmWithdrawalDetail } from "../../hooks/wm/use-wm-withdrawal-detail";
import { useWmDispatchWithdrawal } from "../../hooks/wm/use-wm-dispatch-withdrawal";
import { useWithdrawalFeeQuote } from "../../hooks/withdrawals/use-withdrawal-fee-quote";
import { useEditWithdrawal } from "../../hooks/withdrawals/use-edit-withdrawal";
import { useCancelPendingWithdrawal } from "../../hooks/withdrawals/use-cancel-pending-withdrawal";
import {
  WmLedgerEntry,
  WmReceiptNode,
  WmWithdrawalDetail,
} from "../../api/types/wm";
import { WithdrawalFeeQuoteResponse } from "../../api/types/withdrawals";
import { Button } from "../ui/mantine/button";
import { EmptyState } from "../shared/empty-state";
import { EditWithdrawalModal } from "../shared/edit-withdrawal-modal";
import { evaluateWithdrawalEdit } from "../../lib/edit-permissions";

interface Props {
  withdrawalId: string | null;
  onClose: () => void;
}

const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; ring: string; dot: string }
> = {
  APPROVED: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#067647]/15",
    dot: "bg-[#12B76A]",
  },
  COMPLETED: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#067647]/15",
    dot: "bg-[#12B76A]",
  },
  DISPATCHED: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#5925DC]",
    ring: "ring-[#5925DC]/15",
    dot: "bg-[#5925DC]",
  },
  PENDING: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#B54708]/15",
    dot: "bg-[#F79009]",
  },
  PENDING_PAYMENT: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#B54708]/15",
    dot: "bg-[#F79009]",
  },
  PAID_PENDING_APPROVAL: {
    bg: "bg-[#EFF8FF]",
    text: "text-[#175CD3]",
    ring: "ring-[#175CD3]/15",
    dot: "bg-[#2E90FA]",
  },
  REJECTED: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#B42318]/15",
    dot: "bg-[#F04438]",
  },
  CANCELLED: {
    bg: "bg-[#F9FAFB]",
    text: "text-[#475467]",
    ring: "ring-[#475467]/15",
    dot: "bg-[#667085]",
  },
};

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

const fmtDate = (v?: string | null) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString();
};

const StatusPill = ({ status }: { status?: string | null }) => {
  const s =
    STATUS_STYLES[(status ?? "").toUpperCase()] ?? STATUS_STYLES.PENDING;
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full ring-1 ring-inset",
        s.bg,
        s.ring
      )}
    >
      <span className={clsx("w-1.5 h-1.5 rounded-full", s.dot)} />
      <span className={clsx("text-xs font-semibold", s.text)}>
        {prettyStatus(status) || "—"}
      </span>
    </span>
  );
};

const Field = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex flex-col gap-1">
    <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
      {label}
    </span>
    <span className="text-sm font-semibold text-[#101828]">{value}</span>
  </div>
);

const qtyText = (q?: number | string | null, unit?: string | null) => {
  if (q == null) return "—";
  const v = typeof q === "number" ? q.toLocaleString() : q;
  return `${v}${unit ? ` ${unit}` : ""}`;
};

const NodeRow = ({ node }: { node: WmReceiptNode }) => (
  <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 bg-white px-3 py-2">
    <div className="flex flex-col">
      <span className="text-sm font-semibold text-[#101828]">
        {node.receiptNumber ?? node.receiptCode ?? node.id ?? "—"}
      </span>
      <span className="text-xs text-[#667085]">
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
  billed,
}: {
  quote: WithdrawalFeeQuoteResponse | undefined;
  loading: boolean;
  billed: boolean;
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
  const delta = quote.delta ?? 0;
  const accrued = delta > 0;

  return (
    <div className="rounded-xl border border-[#E0DDFF] bg-gradient-to-br from-[#FBFAFF] via-white to-[#F4F3FF]/40 p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#5925DC]">
          {billed ? "Final fee" : "Live fee preview"}
        </span>
        {quote.policy?.scope && (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-white ring-1 ring-inset ring-[#E0DDFF] text-[#5925DC]">
            {quote.policy.scope.replace(/-/g, " ").replace(/\+/g, " + ")}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col">
          <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
            On the row{billed ? "" : " (provisional)"}
          </span>
          <span className="text-lg font-bold text-[#101828] tabular-nums">
            {fmtMoney(quote.currentlyOnRow?.totalFee, currency)}
          </span>
          {typeof quote.currentlyOnRow?.storageFee === "number" && (
            <span className="text-[11px] text-[#667085] tabular-nums">
              Storage {fmtMoney(quote.currentlyOnRow.storageFee, currency)}
              {typeof quote.currentlyOnRow.handlingFee === "number"
                ? ` · Handling ${fmtMoney(
                    quote.currentlyOnRow.handlingFee,
                    currency
                  )}`
                : ""}
            </span>
          )}
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] font-semibold text-[#5925DC] uppercase tracking-wider">
            {billed ? "Final billed" : "If dispatched now"}
          </span>
          <span className="text-lg font-bold tabular-nums bg-gradient-to-r from-[#3850d9] to-[#7a4cff] bg-clip-text text-transparent">
            {fmtMoney(quote.projectedAtNow?.totalFee, currency)}
          </span>
          {typeof quote.projectedAtNow?.storageFee === "number" && (
            <span className="text-[11px] text-[#667085] tabular-nums">
              Storage {fmtMoney(quote.projectedAtNow.storageFee, currency)}
              {typeof quote.projectedAtNow.handlingFee === "number"
                ? ` · Handling ${fmtMoney(
                    quote.projectedAtNow.handlingFee,
                    currency
                  )}`
                : ""}
            </span>
          )}
        </div>
      </div>

      {delta !== 0 && (
        <div
          className={clsx(
            "flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold w-fit",
            accrued
              ? "bg-[#FFFAEB] text-[#B54708] ring-1 ring-inset ring-[#FEDF89]"
              : "bg-[#ECFDF3] text-[#067647] ring-1 ring-inset ring-[#ABEFC6]"
          )}
        >
          {accrued ? (
            <TrendUp size={12} color="#B54708" variant="Bold" />
          ) : (
            <TrendDown size={12} color="#067647" variant="Bold" />
          )}
          {accrued ? "+" : ""}
          {fmtMoney(delta, currency)} accrued since request
        </div>
      )}
    </div>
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
  detail: WmWithdrawalDetail;
  onDispatch: () => void;
  dispatching: boolean;
  /** Fires the PENDING_PAYMENT cancel path — only ever called when
   *  status === PENDING_PAYMENT, so the BE skips ledger work. */
  onCancelPending: () => void;
  cancelling: boolean;
  feeQuote?: WithdrawalFeeQuoteResponse;
  feeQuoteLoading: boolean;
}) => {
  const lineage =
    detail.receiptLineage ??
    detail.lineage ??
    (detail.receipt ? [detail.receipt] : []);
  const ledger = detail.ledgerTrail ?? detail.ledger ?? detail.timeline ?? [];
  const billed = Boolean(detail.feesBilledAt);
  const showFeeQuote = isApproved(detail.status) || billed;

  const [editOpen, setEditOpen] = useState(false);
  const editWithdrawal = useEditWithdrawal();
  const editDecision = evaluateWithdrawalEdit({
    status: detail.status,
    role: "WM",
  });

  return (
    <div className="flex flex-col gap-4">
      {/* Header card */}
      <div className="relative overflow-hidden rounded-xl border border-gray-100 bg-gradient-to-br from-[#F8F9FF] via-white to-[#FBFAFF] p-4">
        <div className="pointer-events-none absolute -top-12 -right-10 w-40 h-40 rounded-full bg-[#7a4cff]/10 blur-3xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <Box size={20} color="#3850d9" variant="Bold" />
            </span>
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
                Withdrawal
              </span>
              <span className="text-base font-bold text-[#101828] tracking-tight">
                {detail.withdrawalNumber ??
                  detail.withdrawalCode ??
                  detail.reference ??
                  detail.receiptNumber ??
                  detail.id ??
                  "—"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {editDecision.canEdit && (
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="inline-flex items-center gap-1.5 pl-2 pr-2.5 h-8 rounded-lg text-[11px] font-semibold text-[#3850d9] bg-white ring-1 ring-inset ring-[#E0DDFF] hover:bg-[#F4F3FF] cursor-pointer transition-colors"
              >
                <Edit2 size={12} color="#3850d9" variant="Bold" />
                Edit
              </button>
            )}
            <StatusPill status={detail.status} />
          </div>
        </div>
      </div>

      <EditWithdrawalModal
        opened={editOpen}
        onClose={() => setEditOpen(false)}
        withdrawal={{
          id: detail.id,
          reference:
            detail.withdrawalNumber ??
            detail.withdrawalCode ??
            detail.reference ??
            null,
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
      <div className="rounded-xl border border-gray-100 p-4 grid grid-cols-2 gap-x-4 gap-y-4">
        {detail.receiptNumber && (
          <Field label="Receipt No." value={detail.receiptNumber} />
        )}
        {(detail.clientName || detail.name || detail.clientCode) && (
          <Field
            label="Client"
            value={detail.clientName ?? detail.name ?? detail.clientCode}
          />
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
        {(detail.requestedAt || detail.requestDate || detail.createdAt) && (
          <Field
            label="Request date"
            value={fmtDate(
              detail.requestedAt ?? detail.requestDate ?? detail.createdAt
            )}
          />
        )}
      </div>

      {/* Receipt lineage */}
      {lineage.length > 0 && (
        <section className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold text-[#101828]">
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
          <h4 className="text-sm font-semibold text-[#101828]">
            Ledger trail
          </h4>
          <ol className="relative ml-2 border-l border-gray-200 pl-4">
            {ledger.map((e: WmLedgerEntry, i) => (
              <li key={e.id ?? i} className="mb-4 last:mb-0">
                <span className="absolute -left-[5px] mt-1 h-2 w-2 rounded-full bg-[#4F46E5]" />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-[#101828]">
                    {prettyStatus(
                      e.eventType ??
                        e.txnType ??
                        e.action ??
                        e.type ??
                        e.status ??
                        "Event"
                    )}
                  </span>
                  <span className="text-xs text-[#667085]">
                    {fmtDate(e.occurredAt ?? e.createdAt ?? e.timestamp)}
                  </span>
                </div>
                {(e.description ?? e.message) && (
                  <p className="mt-0.5 text-xs text-[#667085]">
                    {e.description ?? e.message}
                  </p>
                )}
                {e.quantity != null && (
                  <p className="mt-0.5 text-xs text-[#667085]">
                    Quantity:{" "}
                    {typeof e.quantity === "number"
                      ? e.quantity.toLocaleString()
                      : e.quantity}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Live fee preview — before dispatch, and the final billed pair after */}
      {showFeeQuote && (
        <FeeQuotePanel
          quote={feeQuote}
          loading={feeQuoteLoading}
          billed={billed}
        />
      )}

      {/* finalFees block — surfaced after a successful dispatch response */}
      {detail.finalFees && billed && (
        <div className="rounded-xl border border-[#ABEFC6] bg-[#ECFDF3] p-4 flex flex-col gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#067647]">
            Dispatched · billed
          </span>
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-xl font-bold tabular-nums text-[#067647]">
              {fmtMoney(
                detail.finalFees.totalFee,
                detail.finalFees.policy?.currency ?? detail.currency
              )}
            </span>
            {detail.finalFees.billedAt && (
              <span className="text-[11px] text-[#067647]/85">
                {fmtDate(detail.finalFees.billedAt)}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Dispatch — only once tenant admin has approved and it isn't yet billed */}
      {isApproved(detail.status) && !billed && (
        <div className="flex flex-col gap-2 border-t border-[#E5E7EB] pt-4">
          <Button
            onClick={onDispatch}
            loading={dispatching}
            classNames={{
              root: "!bg-[#4F46E5] hover:!bg-[#4338CA] !rounded-lg !h-10",
            }}
          >
            Dispatch
          </Button>
          <p className="text-xs text-[#667085]">
            Dispatching recomputes storage to today and bills the client the
            amount shown above.
          </p>
        </div>
      )}

      {/* Cancel — only for PENDING_PAYMENT. The BE's reject path on this
          state is no-ledger-work (just stamps REJECTED), so the WM/owner
          can freely back out a started-but-unpaid request without
          touching the receipt. Post-confirm rows must route through the
          TA reject flow because there's a held child to release first. */}
      {(detail.status ?? "").toUpperCase() === "PENDING_PAYMENT" && (
        <div className="flex flex-col gap-2 border-t border-[#E5E7EB] pt-4">
          <button
            type="button"
            onClick={onCancelPending}
            disabled={cancelling}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-semibold text-[#B42318] rounded-lg border border-[#FECDCA] bg-white hover:bg-[#FEF3F2] cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <CloseCircle size={14} color="#B42318" variant="Bold" />
            {cancelling ? "Cancelling…" : "Cancel request"}
          </button>
          <p className="text-xs text-[#667085]">
            The withdrawal is removed from the client&apos;s pending queue.
            The underlying receipt stays untouched — no ledger work runs
            until payment is confirmed.
          </p>
        </div>
      )}
    </div>
  );
};

export const WithdrawalDetailModal = ({ withdrawalId, onClose }: Props) => {
  const { data, isLoading, isError } = useWmWithdrawalDetail(withdrawalId);
  const dispatch = useWmDispatchWithdrawal();
  const cancelPending = useCancelPendingWithdrawal();
  // Only fetch the fee quote once we know the withdrawal is approved or billed
  // — fee-quote 400s for PENDING rows, so gate on data.status.
  const status = (data?.status ?? "").toUpperCase();
  const billed = Boolean(data?.feesBilledAt);
  const quoteEnabled =
    Boolean(withdrawalId) && (status === "APPROVED" || billed);
  const feeQuote = useWithdrawalFeeQuote(
    quoteEnabled ? withdrawalId : null
  );

  return (
    <Modal
      opened={!!withdrawalId}
      onClose={onClose}
      centered
      size="lg"
      radius="lg"
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      transitionProps={{ transition: "pop", duration: 220 }}
      title={
        <span className="text-base font-semibold tracking-tight text-[#101828]">
          Withdrawal Details
        </span>
      }
      classNames={{
        body: "!pt-2",
        header: "!border-b !border-gray-100 !pb-3",
        content: "!shadow-[0_24px_60px_-20px_rgba(16,24,40,0.25)]",
      }}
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
          onDispatch={() =>
            withdrawalId && dispatch.mutate(withdrawalId)
          }
          cancelling={cancelPending.isPending}
          onCancelPending={() => {
            if (!withdrawalId) return;
            cancelPending.mutate(
              { id: withdrawalId },
              { onSuccess: onClose }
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
    </Modal>
  );
};
