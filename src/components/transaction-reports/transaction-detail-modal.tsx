"use client";

import { Modal, Skeleton } from "@mantine/core";
import clsx from "clsx";
import { motion } from "framer-motion";
import {
  Box1,
  Building,
  Calendar,
  ProfileCircle,
  ReceiptItem,
  TickCircle,
  Warning2,
} from "iconsax-reactjs";

import { useMeTransactionDetail } from "../../hooks/me/use-me-transaction-detail";
import {
  MeLedgerEntry,
  MeLineageNode,
  MeReceiptLineage,
  MeTransactionDetail,
  MeTransactionRecord,
  MeTransactionRecordReceipt,
} from "../../api/types/me";
import { EmptyState } from "../shared/empty-state";
import { formatUnit } from "../request-withdrawal/fee-utils";

interface TransactionDetailModalProps {
  type: string | null;
  transactionId: string | null;
  onClose: () => void;
}

const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; ring: string; dot: string }
> = {
  COMPLETED: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#067647]/15",
    dot: "bg-[#12B76A]",
  },
  APPROVED: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#067647]/15",
    dot: "bg-[#12B76A]",
  },
  ACTIVE: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#067647]/15",
    dot: "bg-[#12B76A]",
  },
  PAID_PENDING_APPROVAL: {
    bg: "bg-[#EFF8FF]",
    text: "text-[#175CD3]",
    ring: "ring-[#175CD3]/15",
    dot: "bg-[#2E90FA]",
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
  PENDING_APPROVAL: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#B54708]/15",
    dot: "bg-[#F79009]",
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
  HELD_LOAN: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#5925DC]",
    ring: "ring-[#5925DC]/15",
    dot: "bg-[#5925DC]",
  },
  HELD_TRADE: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#5925DC]",
    ring: "ring-[#5925DC]/15",
    dot: "bg-[#5925DC]",
  },
};

const TYPE_STYLES: Record<string, { bg: string; text: string; ring: string }> =
  {
    DEPOSIT: {
      bg: "bg-[#EEF2FF]",
      text: "text-[#1D4ED8]",
      ring: "ring-[#1D4ED8]/15",
    },
    WITHDRAWAL: {
      bg: "bg-[#ECFDF3]",
      text: "text-[#067647]",
      ring: "ring-[#067647]/15",
    },
    LOAN: {
      bg: "bg-[#F4F3FF]",
      text: "text-[#5925DC]",
      ring: "ring-[#5925DC]/15",
    },
    PLEDGE: {
      bg: "bg-[#FFFAEB]",
      text: "text-[#B54708]",
      ring: "ring-[#B54708]/15",
    },
    TRADE: {
      bg: "bg-[#F4F3FF]",
      text: "text-[#4A3AFF]",
      ring: "ring-[#4A3AFF]/15",
    },
  };

const formatDateOnly = (value?: string | null) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
};

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const pretty = (raw?: string | null) =>
  (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());

const fmtQty = (qty?: number | string | null, unit?: string | null) => {
  if (qty == null) return "—";
  const num =
    typeof qty === "number" ? qty.toLocaleString() : String(qty);
  const u = formatUnit(unit);
  return u ? `${num} ${u}` : num;
};

const formatMoney = (amount?: number | null, currency = "NGN") => {
  if (typeof amount !== "number") return "—";
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
};

const ownerName = (
  owner?: MeReceiptLineage["owner"] | null
): string | null => {
  if (!owner) return null;
  const full = [owner.firstName, owner.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return full || null;
};

const StatusPill = ({
  status,
  size = "md",
}: {
  status?: string | null;
  size?: "md" | "sm";
}) => {
  const s =
    STATUS_STYLES[(status ?? "").toUpperCase()] ?? STATUS_STYLES.CANCELLED;
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full ring-1 ring-inset",
        size === "sm" ? "py-0.5 px-2" : "py-1 px-2.5",
        s.bg,
        s.ring
      )}
    >
      <span className={clsx("w-1.5 h-1.5 rounded-full", s.dot)} />
      <span
        className={clsx(
          "font-semibold",
          size === "sm" ? "text-[10px]" : "text-xs",
          s.text
        )}
      >
        {pretty(status) || "—"}
      </span>
    </span>
  );
};

const Field = ({
  label,
  value,
  icon,
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
}) => (
  <div className="flex flex-col gap-1">
    <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider flex items-center gap-1">
      {icon}
      {label}
    </span>
    <span className="text-sm font-semibold text-[#101828] break-words">
      {value}
    </span>
  </div>
);

const NodeRow = ({
  node,
  highlight,
}: {
  node: MeLineageNode;
  highlight?: boolean;
}) => (
  <div
    className={clsx(
      "flex items-center justify-between gap-3 rounded-lg border px-3 py-2",
      highlight
        ? "border-[#E0DDFF] bg-[#F4F3FF]"
        : "border-gray-100 bg-white"
    )}
  >
    <div className="flex flex-col">
      <span className="text-sm font-semibold text-[#101828]">
        {node.receiptNumber ?? node.id ?? "—"}
      </span>
      <span className="text-xs text-[#667085]">
        {[node.commodity ?? node.commodityName, fmtQty(node.quantity, node.unit)]
          .filter((v): v is string => Boolean(v) && v !== "—")
          .join(" · ") || "—"}
      </span>
    </div>
    <StatusPill status={node.status} size="sm" />
  </div>
);

/* ──────────────────────────── Sections ──────────────────────────── */

const HeroAmount = ({
  type,
  record,
  receipt,
  unit,
}: {
  type: string;
  record: MeTransactionRecord;
  receipt: MeTransactionRecordReceipt | null | undefined;
  unit?: string | null;
}) => {
  // For WITHDRAWAL / TRADE / PLEDGE, the headline is the transaction quantity.
  // For DEPOSIT, it's the deposited quantity. We surface the receipt's full
  // balance underneath for partial-withdrawal context.
  const txnQty =
    typeof record.quantity === "number"
      ? record.quantity
      : Number(record.quantity);
  const receiptQty =
    typeof receipt?.quantity === "number"
      ? receipt.quantity
      : receipt?.quantity != null
      ? Number(receipt.quantity)
      : null;
  const u = formatUnit(unit);

  return (
    <div
      className="relative overflow-hidden rounded-xl p-5 text-white shadow-[0_14px_38px_-18px_rgba(40,30,160,0.45)]"
      style={{
        backgroundImage:
          "radial-gradient(at 12% 28%, rgba(123,76,255,0.55) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.55) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
      }}
    >
      <div className="pointer-events-none absolute -top-12 -right-8 w-44 h-44 rounded-full bg-[#7a4cff]/30 blur-3xl" />
      <div className="relative flex items-end justify-between gap-4 flex-wrap">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/70">
            {pretty(type)} quantity
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-bold tabular-nums tracking-tight bg-gradient-to-r from-white to-emerald-200 bg-clip-text text-transparent">
              {Number.isFinite(txnQty) ? txnQty.toLocaleString() : "—"}
            </span>
            {u && (
              <span className="text-sm font-semibold text-white/85">{u}</span>
            )}
          </div>
          {receiptQty !== null && Number.isFinite(receiptQty) && (
            <span className="text-[11px] text-white/65 tabular-nums">
              out of {receiptQty.toLocaleString()}
              {u ? ` ${u}` : ""} on the receipt
            </span>
          )}
        </div>

        {typeof record.totalFee === "number" && (
          <div className="flex flex-col items-end gap-0.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/70">
              Total fee
            </span>
            <span className="text-lg font-bold tabular-nums tracking-tight text-white">
              {formatMoney(record.totalFee, record.currency ?? "NGN")}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

const ReceiptPanel = ({
  receipt,
}: {
  receipt: MeTransactionRecordReceipt;
}) => {
  const commodity = receipt.commodity;
  const warehouse = receipt.warehouse;
  const unitLabel = formatUnit(commodity?.unitOfMeasure);

  return (
    <section className="rounded-xl border border-gray-100 bg-white p-4 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#F4F3FF] text-[#5925DC]">
            <ReceiptItem size={16} color="currentColor" variant="Bold" />
          </span>
          <div className="flex flex-col leading-tight">
            <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
              Receipt
            </span>
            <span className="text-sm font-bold text-[#101828] font-mono">
              {receipt.receiptNumber ?? receipt.id ?? "—"}
            </span>
          </div>
        </div>
        <StatusPill status={receipt.approvalStatus ?? receipt.status} />
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-4">
        <Field
          label="Commodity"
          icon={<Box1 size={10} color="#667085" variant="Bold" />}
          value={
            <span className="flex flex-col">
              <span>{commodity?.name ?? "—"}</span>
              {commodity?.code && (
                <span className="text-[10px] font-mono tracking-wider text-[#5925DC] font-semibold">
                  {commodity.code}
                </span>
              )}
            </span>
          }
        />
        <Field
          label="Warehouse"
          icon={<Building size={10} color="#667085" variant="Bold" />}
          value={
            <span className="flex flex-col">
              <span>{warehouse?.name ?? "—"}</span>
              {warehouse?.location && (
                <span className="text-[11px] text-[#667085] font-normal">
                  {warehouse.location}
                </span>
              )}
            </span>
          }
        />
        <Field
          label="Balance"
          value={fmtQty(receipt.quantity, commodity?.unitOfMeasure)}
        />
        {receipt.grade != null && receipt.grade !== "" && (
          <Field label="Grade" value={String(receipt.grade)} />
        )}
        <Field
          label="Deposit date"
          icon={<Calendar size={10} color="#667085" variant="Bold" />}
          value={formatDateOnly(receipt.dateOfDeposit)}
        />
        <Field
          label="Expiry"
          icon={<Calendar size={10} color="#667085" variant="Bold" />}
          value={formatDateOnly(receipt.expiryDate)}
        />
        {commodity?.gradingLogic && (
          <Field
            label="Grading logic"
            value={
              <span className="flex items-center gap-1.5">
                {pretty(commodity.gradingLogic)}
                {typeof commodity.numberOfGrades === "number" && (
                  <span className="inline-flex items-center px-1.5 py-px rounded text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-[#475467] ring-1 ring-inset ring-gray-200">
                    {commodity.numberOfGrades} grades
                  </span>
                )}
              </span>
            }
          />
        )}
        {unitLabel && (
          <Field
            label="Unit"
            value={
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider bg-[#F4F3FF] text-[#5925DC] ring-1 ring-inset ring-[#E0DDFF]">
                {unitLabel}
              </span>
            }
          />
        )}
      </div>
    </section>
  );
};

const FeesPanel = ({
  record,
}: {
  record: MeTransactionRecord;
}) => {
  const currency = record.currency ?? "NGN";
  const rows: { label: string; amount: number; subtle?: boolean }[] = [];
  if (typeof record.storageFee === "number")
    rows.push({ label: "Storage fee", amount: record.storageFee });
  if (typeof record.handlingFee === "number")
    rows.push({ label: "Handling fee", amount: record.handlingFee });

  if (rows.length === 0 && typeof record.totalFee !== "number") return null;

  return (
    <section className="rounded-xl border border-gray-100 bg-white p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-[#101828]">
          Fees breakdown
        </span>
        <span className="text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-[#475467] px-2 py-0.5 rounded ring-1 ring-inset ring-gray-200">
          {currency}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {rows.map((r) => (
          <div
            key={r.label}
            className="flex items-center justify-between text-sm"
          >
            <span className="text-[#475467]">{r.label}</span>
            <span className="font-semibold text-[#101828] tabular-nums">
              {formatMoney(r.amount, currency)}
            </span>
          </div>
        ))}
        {typeof record.totalFee === "number" && (
          <div className="flex items-center justify-between pt-2 mt-1 border-t border-dashed border-gray-200">
            <span className="text-sm font-bold text-[#101828]">Total</span>
            <span className="text-base font-bold tabular-nums bg-gradient-to-r from-[#3850d9] to-[#7a4cff] bg-clip-text text-transparent">
              {formatMoney(record.totalFee, currency)}
            </span>
          </div>
        )}
        {record.feesBilledAt && (
          <span className="text-[11px] text-[#98A2B3] mt-1">
            Billed {formatDateTime(record.feesBilledAt)}
          </span>
        )}
      </div>
    </section>
  );
};

const ApprovalPanel = ({
  record,
}: {
  record: MeTransactionRecord;
}) => {
  const approved = Boolean(record.approvedAt || record.approvedById);
  const rejected = Boolean(record.rejectionReason);
  if (!approved && !rejected) return null;

  return (
    <section
      className={clsx(
        "rounded-xl border p-4 flex items-start gap-3",
        rejected
          ? "border-[#FECDCA] bg-[#FEF3F2]"
          : "border-[#ABEFC6] bg-[#ECFDF3]"
      )}
    >
      <span
        className={clsx(
          "inline-flex items-center justify-center w-9 h-9 rounded-lg flex-shrink-0",
          rejected ? "bg-white text-[#B42318]" : "bg-white text-[#067647]"
        )}
      >
        {rejected ? (
          <Warning2 size={18} color="currentColor" variant="Bold" />
        ) : (
          <TickCircle size={18} color="currentColor" variant="Bold" />
        )}
      </span>
      <div className="flex flex-col gap-0.5 min-w-0 flex-1">
        <span
          className={clsx(
            "text-sm font-bold tracking-tight",
            rejected ? "text-[#B42318]" : "text-[#067647]"
          )}
        >
          {rejected ? "Rejected" : "Approved"}
        </span>
        {rejected ? (
          <span className="text-xs text-[#93370D] leading-relaxed">
            {record.rejectionReason}
          </span>
        ) : (
          <span className="text-xs text-[#067647]/90">
            {record.approvedAt
              ? formatDateTime(record.approvedAt)
              : "Approval recorded"}
          </span>
        )}
      </div>
    </section>
  );
};

const OwnerStrip = ({
  lineage,
}: {
  lineage: MeReceiptLineage;
}) => {
  const name = ownerName(lineage.owner);
  if (!name) return null;
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-3 flex items-center gap-3">
      <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-[#EEF2FF] to-[#F4F3FF] text-[#5925DC]">
        <ProfileCircle size={18} color="currentColor" variant="Bold" />
      </span>
      <div className="flex flex-col leading-tight">
        <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
          Owner
        </span>
        <span className="text-sm font-semibold text-[#101828]">{name}</span>
      </div>
    </div>
  );
};

const Provenance = ({
  lineage,
  focusedId,
}: {
  lineage: MeReceiptLineage;
  focusedId?: string | null;
}) => {
  const path = lineage.provenance?.pathToRoot ?? [];
  if (path.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <h4 className="text-sm font-semibold text-[#101828]">
        Provenance (path to root)
      </h4>
      <div className="flex flex-col gap-2">
        {path.map((p, i) => (
          <NodeRow
            key={p.id ?? i}
            node={p}
            highlight={p.id === focusedId}
          />
        ))}
      </div>
      {lineage.origin?.sourceEvent?.eventType && (
        <span className="text-[11px] text-[#98A2B3]">
          Origin: {pretty(lineage.origin.sourceEvent.eventType)}
        </span>
      )}
    </section>
  );
};

const Descendants = ({
  lineage,
}: {
  lineage: MeReceiptLineage;
}) => {
  const list = lineage.descendants ?? [];
  if (list.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-[#101828]">Descendants</h4>
        <span className="text-[11px] font-semibold text-[#98A2B3] tabular-nums">
          {list.length}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {list.map((c, i) => (
          <NodeRow key={c.id ?? i} node={c} />
        ))}
      </div>
    </section>
  );
};

const Timeline = ({
  events,
}: {
  events: MeLedgerEntry[];
}) => {
  if (events.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <h4 className="text-sm font-semibold text-[#101828]">Timeline</h4>
      <ol className="relative ml-2 border-l border-gray-200 pl-4">
        {events.map((e, i) => (
          <li key={e.id ?? i} className="mb-4 last:mb-0">
            <span className="absolute -left-[5px] mt-1 h-2 w-2 rounded-full bg-[#4F46E5]" />
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-[#101828]">
                {pretty(
                  e.eventType ??
                    e.txnType ??
                    e.action ??
                    e.status ??
                    "Event"
                )}
              </span>
              <span className="text-xs text-[#667085]">
                {formatDateTime(e.occurredAt ?? e.createdAt ?? e.timestamp)}
              </span>
            </div>
            {(e.description ?? e.message) && (
              <p className="mt-0.5 text-xs text-[#667085]">
                {e.description ?? e.message}
              </p>
            )}
            {e.quantity != null && (
              <p className="mt-0.5 text-xs text-[#667085]">
                Quantity: {fmtQty(e.quantity)}
              </p>
            )}
            {(e.actor || e.actorRole) && (
              <p className="mt-0.5 text-[11px] text-[#98A2B3]">
                {[e.actor, e.actorRole].filter(Boolean).join(" · ")}
              </p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
};

/* ──────────────────────────── Body ──────────────────────────── */

const Body = ({
  detail,
  fallbackId,
}: {
  detail: MeTransactionDetail;
  fallbackId: string;
}) => {
  const typeKey = (detail.type ?? "").toString().toUpperCase();
  const typeStyle = TYPE_STYLES[typeKey];

  const record = detail.record ?? null;
  const receipt = record?.receipt ?? null;
  const lineage = detail.receiptLineage ?? null;

  const reference = record?.reference ?? fallbackId;
  const status = record?.status ?? null;

  // Prefer transaction-level ledger trail; fall back to the receipt-level
  // timeline embedded inside lineage (this is what the backend currently
  // populates for WITHDRAWAL detail).
  const events: MeLedgerEntry[] =
    (Array.isArray(detail.ledgerTrail) && detail.ledgerTrail.length > 0
      ? detail.ledgerTrail
      : lineage?.timeline) ?? [];

  // Unit to use for quantity display: prefer the receipt-embedded unit,
  // fall back to lineage.unit.
  const unit = receipt?.commodity?.unitOfMeasure ?? lineage?.unit ?? null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col gap-4"
    >
      {/* Header card */}
      <div className="relative overflow-hidden rounded-xl border border-gray-100 bg-gradient-to-br from-[#F8F9FF] via-white to-[#FBFAFF] p-4">
        <div className="pointer-events-none absolute -top-12 -right-10 w-40 h-40 rounded-full bg-[#7a4cff]/10 blur-3xl" />
        <div className="relative flex items-start justify-between gap-3 flex-wrap">
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
              Reference
            </span>
            <span className="text-base font-bold text-[#101828] tracking-tight font-mono break-all">
              {reference}
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {typeStyle && (
                <span
                  className={clsx(
                    "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ring-1 ring-inset",
                    typeStyle.bg,
                    typeStyle.text,
                    typeStyle.ring
                  )}
                >
                  {pretty(detail.type)}
                </span>
              )}
              {status && <StatusPill status={status} size="sm" />}
            </div>
          </div>
          <div className="flex flex-col gap-0.5 items-end text-right">
            {record?.createdAt && (
              <span className="text-[11px] text-[#98A2B3]">
                Created {formatDateTime(record.createdAt)}
              </span>
            )}
            {record?.updatedAt && record.updatedAt !== record.createdAt && (
              <span className="text-[11px] text-[#98A2B3]">
                Updated {formatDateTime(record.updatedAt)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Hero quantity / fee band */}
      {record && (
        <HeroAmount
          type={detail.type ?? ""}
          record={record}
          receipt={receipt}
          unit={unit}
        />
      )}

      {/* Reason / planned date — only when withdrawal-like fields are present */}
      {record && (record.reason || record.plannedDate) && (
        <div className="rounded-xl border border-gray-100 bg-white p-4 grid grid-cols-2 gap-x-4 gap-y-4">
          {record.reason && <Field label="Reason" value={record.reason} />}
          {record.plannedDate && (
            <Field
              label="Planned date"
              icon={<Calendar size={10} color="#667085" variant="Bold" />}
              value={formatDateOnly(record.plannedDate)}
            />
          )}
        </div>
      )}

      {/* Approval / rejection state */}
      {record && <ApprovalPanel record={record} />}

      {/* Owner */}
      {lineage && <OwnerStrip lineage={lineage} />}

      {/* Receipt panel */}
      {receipt && <ReceiptPanel receipt={receipt} />}

      {/* Fees breakdown */}
      {record && <FeesPanel record={record} />}

      {/* Provenance / descendants / timeline */}
      {lineage && (
        <Provenance lineage={lineage} focusedId={lineage.id ?? receipt?.id} />
      )}
      {lineage && <Descendants lineage={lineage} />}
      {events.length > 0 && <Timeline events={events} />}
    </motion.div>
  );
};

export const TransactionDetailModal = ({
  type,
  transactionId,
  onClose,
}: TransactionDetailModalProps) => {
  const { data, isLoading, isError } = useMeTransactionDetail(
    type,
    transactionId
  );

  return (
    <Modal
      opened={!!transactionId && !!type}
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
        body: "!pt-2 max-h-[80vh] overflow-y-auto",
        header: "!border-b !border-gray-100 !pb-3",
        content: "!shadow-[0_24px_60px_-20px_rgba(16,24,40,0.25)]",
      }}
    >
      {isLoading ? (
        <div className="flex flex-col gap-3 py-2">
          <Skeleton height={88} radius="md" />
          <Skeleton height={96} radius="md" />
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} height={56} radius="md" />
            ))}
          </div>
          <Skeleton height={140} radius="md" />
        </div>
      ) : isError ? (
        <EmptyState
          tone="error"
          compact
          title="Couldn't load this transaction"
          description="The transaction details failed to load."
        />
      ) : data ? (
        <Body detail={data} fallbackId={transactionId ?? ""} />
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
