"use client";

import { Modal, Skeleton } from "@mantine/core";
import clsx from "clsx";
import { Receipt21 } from "iconsax-reactjs";

import { useWmTransactionDetail } from "../../hooks/wm/use-wm-transaction-detail";
import {
  WmLedgerEntry,
  WmReceiptNode,
  WmTransactionDetail,
} from "../../api/types/wm";
import { EmptyState } from "../shared/empty-state";

interface Props {
  type: string | null;
  id: string | null;
  onClose: () => void;
}

const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; ring: string; dot: string }
> = {
  SUCCESS: {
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
  PENDING: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#B54708]/15",
    dot: "bg-[#F79009]",
  },
  FAILED: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#B42318]/15",
    dot: "bg-[#F04438]",
  },
  REJECTED: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#B42318]/15",
    dot: "bg-[#F04438]",
  },
};

const pretty = (raw?: string | null) =>
  (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());

const fmtDate = (v?: string | null) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString();
};

const qtyText = (q?: number | string | null, unit?: string | null) => {
  if (q == null) return "—";
  const v = typeof q === "number" ? q.toLocaleString() : q;
  return `${v}${unit ? ` ${unit}` : ""}`;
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
        {pretty(status) || "—"}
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
    <span className="text-sm font-semibold text-[#101828] break-all">
      {value}
    </span>
  </div>
);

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

const warehouseText = (
  w?: WmTransactionDetail["warehouse"]
): string | null => {
  if (!w) return null;
  if (typeof w === "string") return w;
  return [w.name, w.location].filter(Boolean).join(" · ") || null;
};

const ownerName = (txn: WmTransactionDetail): string | null => {
  if (txn.clientName) return txn.clientName;
  if (txn.name) return txn.name;
  if (txn.owner) {
    const full = [txn.owner.firstName, txn.owner.lastName]
      .filter(Boolean)
      .join(" ");
    if (full) return full;
  }
  return null;
};

const Body = ({ txn }: { txn: WmTransactionDetail }) => {
  const prov = txn.provenance;
  const lineage: WmReceiptNode[] = Array.isArray(prov)
    ? prov
    : Array.isArray(prov?.pathToRoot)
    ? prov.pathToRoot
    : txn.pathToRoot ??
      txn.receiptLineage ??
      txn.lineage ??
      (txn.receipt ? [txn.receipt] : []);
  const ledger = txn.ledgerTrail ?? txn.ledger ?? txn.timeline ?? [];
  const headerRef =
    txn.receiptNumber ?? txn.reference ?? txn.transactionId ?? txn.id;
  const dateValue =
    txn.date ??
    txn.createdAt ??
    ledger.find((e) => e.occurredAt ?? e.createdAt)?.occurredAt ??
    ledger.find((e) => e.occurredAt ?? e.createdAt)?.createdAt;
  const originText =
    txn.origin?.sourceTxnType ?? txn.origin?.sourceEvent?.eventType ?? null;

  return (
    <div className="flex flex-col gap-4">
      <div className="relative overflow-hidden rounded-xl border border-gray-100 bg-gradient-to-br from-[#F8F9FF] via-white to-[#FBFAFF] p-4">
        <div className="pointer-events-none absolute -top-12 -right-10 w-40 h-40 rounded-full bg-[#7a4cff]/10 blur-3xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <Receipt21 size={20} color="#3850d9" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
                Transaction
              </span>
              <span className="text-sm font-bold text-[#101828] tracking-tight break-all">
                {headerRef}
              </span>
            </div>
          </div>
          <StatusPill status={txn.status} />
        </div>
      </div>

      <div className="rounded-xl border border-gray-100 p-4 grid grid-cols-2 gap-x-4 gap-y-4">
        {txn.type && <Field label="Type" value={pretty(txn.type)} />}
        {ownerName(txn) && (
          <Field label="Client" value={ownerName(txn)} />
        )}
        {txn.commodity && <Field label="Commodity" value={txn.commodity} />}
        {txn.quantity != null && (
          <Field
            label="Quantity"
            value={qtyText(txn.quantity, txn.unit)}
          />
        )}
        {warehouseText(txn.warehouse) && (
          <Field label="Warehouse" value={warehouseText(txn.warehouse)} />
        )}
        {txn.amount != null && (
          <Field
            label="Amount"
            value={
              typeof txn.amount === "number"
                ? `₦${txn.amount.toLocaleString()}`
                : txn.amount
            }
          />
        )}
        {(txn.receiptNumber || txn.receiptId) && (
          <Field
            label="Receipt"
            value={txn.receiptNumber ?? txn.receiptId}
          />
        )}
        {txn.counterparty && (
          <Field label="Counterparty" value={txn.counterparty} />
        )}
        {txn.group && <Field label="Group" value={pretty(txn.group)} />}
        {txn.approvalStatus && (
          <Field label="Approval" value={pretty(txn.approvalStatus)} />
        )}
        {originText && (
          <Field label="Origin" value={pretty(originText)} />
        )}
        <Field label="Date" value={fmtDate(dateValue)} />
      </div>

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
                    {pretty(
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
    </div>
  );
};

export const WmTransactionDetailModal = ({ type, id, onClose }: Props) => {
  const { data, isLoading, isError } = useWmTransactionDetail(type, id);

  return (
    <Modal
      opened={!!id}
      onClose={onClose}
      centered
      size="lg"
      radius="lg"
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      transitionProps={{ transition: "pop", duration: 220 }}
      title={
        <span className="text-base font-semibold tracking-tight text-[#101828]">
          Transaction Details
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
          title="Couldn't load this transaction"
          description="The transaction details failed to load."
        />
      ) : data && Object.keys(data).length > 0 ? (
        <Body txn={data} />
      ) : (
        <EmptyState
          compact
          title="Transaction not found"
          description="We couldn't locate this transaction."
        />
      )}
    </Modal>
  );
};
