"use client";

import { useEffect, useState } from "react";
import { Modal, Skeleton } from "@mantine/core";
import clsx from "clsx";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight2,
  Building,
  Coin,
  ReceiptItem,
} from "iconsax-reactjs";

import { useReceiptDetail } from "../../hooks/receipts/use-receipt-detail";
import {
  ReceiptDetail,
  ReceiptLineageNode,
  ReceiptManagerRef,
  ReceiptTimelineEntry,
} from "../../api/types/receipts";
import { useAuth } from "../../contexts/auth-context";
import { useReceiptEncumbrance } from "../../hooks/collateral/use-receipt-encumbrance";
import { UserRole } from "../../types/auth";
import { EmptyState } from "../shared/empty-state";
import { PersonAvatar } from "../shared/person-avatar";
import { formatUnit } from "../request-withdrawal/fee-utils";
import { PledgeModal } from "./pledge-modal";
import { ReceiptEncumbrancePanel } from "./receipt-encumbrance-panel";
import { RequestReleaseModal } from "./request-release-modal";

/** Resolve warehouse display from either the legacy string or the new
 *  `{ name, location }` object the backend now ships on the detail endpoint. */
const warehouseLabel = (receipt: ReceiptDetail): string | null => {
  const w = receipt.warehouse;
  if (w && typeof w === "object") {
    const parts = [w.name, w.location].filter((s) =>
      Boolean(s && String(s).trim()),
    );
    if (parts.length > 0) return parts.join(" · ");
  }
  if (typeof w === "string" && w.trim()) return w;
  if (receipt.warehouseName) return receipt.warehouseName;
  return null;
};

interface PersonLabel {
  name: string;
  code?: string | null;
  photoUrl?: string | null;
}

const personLabel = (m?: ReceiptManagerRef | null): PersonLabel | null => {
  if (!m) return null;
  const photoUrl = m.profilePhotoUrl ?? null;
  if (m.name && m.name.trim())
    return { name: m.name.trim(), code: m.managerCode, photoUrl };
  const joined = [m.firstName, m.lastName]
    .filter((s): s is string => Boolean(s && s.trim()))
    .join(" ");
  if (joined) return { name: joined, code: m.managerCode, photoUrl };
  return null;
};

const managerLabel = (receipt: ReceiptDetail): PersonLabel | null =>
  personLabel(receipt.manager);

/**
 * Resolve the admin who admitted the receipt — same shape as `manager` but
 * sourced from the new `approvedBy` join on the backend. Returns null when
 * the row pre-dates approval tracking (legacy receipts).
 */
const approverLabel = (receipt: ReceiptDetail): PersonLabel | null =>
  personLabel(receipt.approvedBy);

const formatMoney = (amount?: number | null, currency = "NGN") => {
  if (typeof amount !== "number") return "—";
  const symbol =
    currency === "USD"
      ? "$"
      : currency === "EUR"
        ? "€"
        : currency === "GBP"
          ? "£"
          : "₦";
  return `${symbol}${amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const STORAGE_FEE_RATE_SUFFIX: Record<string, string> = {
  PER_MT_PER_MONTH: "per MT / month",
  PER_MT_PER_DAY: "per MT / day",
  PER_BAG_PER_WEEK: "per bag / week",
  FLAT_RATE: "flat (one-off)",
};

const STORAGE_FEE_SCOPE_LABELS: Record<string, string> = {
  "warehouse+commodity": "Warehouse + commodity",
  warehouse: "Warehouse-wide",
  commodity: "Commodity-wide",
  "tenant-default": "Tenant default",
};

interface ReceiptDetailModalProps {
  receiptId: string | null;
  onClose: () => void;
}

const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; ring: string; dot: string }
> = {
  ACTIVE: {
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
  PENDING_APPROVAL: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#B54708]/15",
    dot: "bg-[#F79009]",
  },
  PARTIALLY_WITHDRAWN: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#B54708]/15",
    dot: "bg-[#B54708]",
  },
  PLEDGED: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#5925DC]",
    ring: "ring-[#5925DC]/15",
    dot: "bg-[#5925DC]",
  },
  LIEN: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#B42318]/15",
    dot: "bg-[#F04438]",
  },
  LIENED: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#B42318]/15",
    dot: "bg-[#F04438]",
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
  WITHDRAWN: {
    bg: "bg-[#F9FAFB]",
    text: "text-[#475467]",
    ring: "ring-[#475467]/15",
    dot: "bg-[#667085]",
  },
  CANCELLED: {
    bg: "bg-[#F9FAFB]",
    text: "text-[#475467]",
    ring: "ring-[#475467]/15",
    dot: "bg-[#667085]",
  },
  EXPIRED: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#B42318]/15",
    dot: "bg-[#F04438]",
  },
  TRADED: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#4A3AFF]",
    ring: "ring-[#4A3AFF]/15",
    dot: "bg-[#4A3AFF]",
  },
};

const prettyStatus = (raw?: string | null) =>
  (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());

const fmtDate = (v?: string | null) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? v
    : d.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
};

const fmtQty = (qty?: number | string | null, unit?: string | null) => {
  if (qty == null) return "—";
  const q = typeof qty === "number" ? qty.toLocaleString() : qty;
  const u = formatUnit(unit);
  return `${q}${u ? ` ${u}` : ""}`;
};

const StatusPill = ({ status }: { status?: string | null }) => {
  const s =
    STATUS_STYLES[(status ?? "").toUpperCase()] ?? STATUS_STYLES.WITHDRAWN;
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full ring-1 ring-inset",
        s.bg,
        s.ring,
      )}
    >
      <span className={clsx("w-1.5 h-1.5 rounded-full", s.dot)} />
      <span className={clsx("text-xs font-semibold", s.text)}>
        {prettyStatus(status) || "—"}
      </span>
    </span>
  );
};

const Field = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex flex-col gap-1">
    <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
      {label}
    </span>
    <span className="text-sm font-semibold text-[#101828]">{value}</span>
  </div>
);

const lineageReceiptNo = (n?: ReceiptLineageNode | null) =>
  n?.receiptNumber ?? n?.id ?? "—";

// const lineageQty = (n?: ReceiptLineageNode | null) => {
//   if (!n) return "—";
//   return fmtQty(n.quantity, n.unit ?? undefined);
// };

const NodeRow = ({
  node,
  onClick,
}: {
  node: ReceiptLineageNode;
  onClick?: (id: string) => void;
}) => {
  const total = typeof node.quantity === "number" ? node.quantity : null;
  const available =
    typeof node.quantityAvailable === "number" ? node.quantityAvailable : null;
  const isPartial = total !== null && available !== null && available !== total;
  const u = formatUnit(node.unit);

  const meta: string[] = [];
  if (node.commodityName || node.commodity) {
    meta.push((node.commodityName ?? node.commodity) as string);
  }
  if (total !== null) {
    meta.push(
      isPartial
        ? `${available!.toLocaleString()} / ${total.toLocaleString()}${u ? ` ${u}` : ""}`
        : `${total.toLocaleString()}${u ? ` ${u}` : ""}`,
    );
  } else if (available !== null) {
    meta.push(`${available.toLocaleString()}${u ? ` ${u}` : ""}`);
  }
  if (node.grade != null && node.grade !== "") {
    meta.push(`Grade ${node.grade}`);
  }
  if (node.warehouseName) meta.push(node.warehouseName);
  if (node.dateOfDeposit) meta.push(fmtDate(node.dateOfDeposit));

  const clickable = Boolean(onClick && node.id);
  const handle = () => {
    if (clickable && node.id) onClick?.(node.id);
  };

  return (
    <div
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      onClick={handle}
      onKeyDown={(e) => {
        if (!clickable) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handle();
        }
      }}
      className={clsx(
        "flex items-center justify-between gap-3 rounded-lg border bg-white px-3 py-2.5 transition-colors group",
        clickable
          ? "border-gray-100 hover:border-[#E0DDFF] hover:bg-[#F4F3FF]/40 cursor-pointer"
          : "border-gray-100",
      )}
    >
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="text-sm font-semibold text-[#101828] tracking-tight font-mono">
          {lineageReceiptNo(node)}
        </span>
        <span className="text-xs text-[#667085] truncate">
          {meta.length > 0 ? meta.join(" · ") : "—"}
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <StatusPill status={node.status ?? null} />
        {clickable && (
          <ArrowRight2
            size={14}
            color="#98A2B3"
            className="opacity-0 group-hover:opacity-100 transition-opacity"
          />
        )}
      </div>
    </div>
  );
};

const Body = ({
  receipt,
  onDrillDown,
}: {
  receipt: ReceiptDetail;
  onDrillDown: (id: string) => void;
}) => {
  const commodity = receipt.commodityName ?? receipt.commodity ?? "—";
  const warehouse = warehouseLabel(receipt);
  const manager = managerLabel(receipt);
  const approver = approverLabel(receipt);
  const total = receipt.quantity;
  const available =
    typeof receipt.quantityAvailable === "number"
      ? receipt.quantityAvailable
      : null;

  // BE persists both `grade` (human-confirmed) and `computedGrade` (scorer
  // output). They're usually identical; we only show the parenthetical
  // when they diverge so a routine receipt stays uncluttered.
  const gradeRaw =
    receipt.grade != null && receipt.grade !== "" ? String(receipt.grade) : null;
  const computedGradeRaw =
    receipt.computedGrade != null && receipt.computedGrade !== ""
      ? String(receipt.computedGrade)
      : null;
  const gradeLabel = (() => {
    if (!gradeRaw && !computedGradeRaw) return null;
    if (gradeRaw && computedGradeRaw && gradeRaw !== computedGradeRaw) {
      return `${gradeRaw} (computed: ${computedGradeRaw})`;
    }
    return gradeRaw ?? computedGradeRaw;
  })();
  const withdrawn =
    typeof total === "number" && available !== null
      ? Math.max(total - available, 0)
      : null;

  // Prefer the new provenance.pathToRoot for the lineage; fall back to the
  // legacy parentReceipt for pre-migration responses.
  const pathToRoot =
    receipt.provenance?.pathToRoot ??
    (receipt.parentReceipt ? [receipt.parentReceipt] : []);
  const descendants = receipt.descendants ?? receipt.childReceipts ?? [];
  const timeline: ReceiptTimelineEntry[] = receipt.timeline ?? [];

  const request = receipt.request ?? null;
  const policy = receipt.storageFeePolicy ?? null;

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
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <ReceiptItem size={20} color="#3850d9" variant="Bold" />
            </span>
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
                Receipt No.
              </span>
              <span className="text-base font-bold text-[#101828] tracking-tight">
                {receipt.receiptNumber}
              </span>
            </div>
          </div>
          <StatusPill status={receipt.status} />
        </div>
      </div>

      {/* Quantity strip — total / available / withdrawn */}
      {(typeof total === "number" || available !== null) && (
        <div className="rounded-xl border border-gray-100 bg-white grid grid-cols-3 divide-x divide-gray-100 overflow-hidden">
          <div className="p-4 flex flex-col gap-0.5">
            <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
              Total
            </span>
            <span className="text-base font-bold text-[#101828] tabular-nums">
              {fmtQty(total, receipt.unit ?? undefined)}
            </span>
          </div>
          <div className="p-4 flex flex-col gap-0.5">
            <span className="text-[10px] font-semibold text-[#067647] uppercase tracking-wider">
              Available
            </span>
            <span className="text-base font-bold text-[#067647] tabular-nums">
              {available !== null
                ? fmtQty(available, receipt.unit ?? undefined)
                : "—"}
            </span>
          </div>
          <div className="p-4 flex flex-col gap-0.5">
            <span className="text-[10px] font-semibold text-[#475467] uppercase tracking-wider">
              Withdrawn
            </span>
            <span className="text-base font-bold text-[#475467] tabular-nums">
              {withdrawn !== null
                ? fmtQty(withdrawn, receipt.unit ?? undefined)
                : "—"}
            </span>
          </div>
        </div>
      )}

      {/* Active request banner — only on HELD_* rows. Surfaces the workflow
          state the user actually asked for (e.g. "withdrawal W-xxx · Paid
          pending approval") so it's obvious why the receipt is held and
          what stage it's at. */}
      {request && (
        <section className="rounded-xl border border-[#FEDF89] bg-gradient-to-br from-[#FFFBEB] via-white to-[#FFFAEB] p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#FEDF89] text-[#B54708]">
                <Coin size={16} color="currentColor" variant="Bold" />
              </span>
              <div className="flex flex-col leading-tight">
                <span className="text-[10px] font-semibold text-[#B54708] uppercase tracking-wider">
                  Currently held by
                </span>
                <span className="text-sm font-bold text-[#101828]">
                  {prettyStatus(request.kind)}
                  {request.reference ? ` · ${request.reference}` : ""}
                </span>
              </div>
            </div>
            {request.status && <StatusPill status={request.status} />}
          </div>
          <div className="flex items-center gap-4 flex-wrap text-xs text-[#475467] pl-10">
            {request.quantity != null && (
              <span className="tabular-nums">
                Qty {fmtQty(request.quantity, receipt.unit ?? undefined)}
              </span>
            )}
            {typeof request.amount === "number" && (
              <span className="tabular-nums">
                Amount {formatMoney(request.amount, request.currency ?? "NGN")}
              </span>
            )}
            {request.requestedAt && (
              <span>Requested {fmtDate(request.requestedAt)}</span>
            )}
          </div>
        </section>
      )}

      {/* Details grid — vital fields for a printed/emailed receipt:
          commodity, grade, warehouse, deposit + expiry dates, and the
          signature-line audit (filed by / approved by + approved on). */}
      <div className="rounded-xl border border-gray-100 p-4 grid grid-cols-2 gap-x-4 gap-y-4">
        <Field label="Commodity" value={commodity} />
        {gradeLabel && <Field label="Grade" value={gradeLabel} />}
        {warehouse && <Field label="Warehouse" value={warehouse} />}
        <Field label="Status" value={prettyStatus(receipt.status)} />
        {receipt.approvalStatus && (
          <Field
            label="Approval"
            value={prettyStatus(receipt.approvalStatus)}
          />
        )}
        <Field
          label="Date of Deposit"
          value={fmtDate(receipt.dateOfDeposit ?? receipt.depositDate)}
        />
        <Field label="Expiry Date" value={fmtDate(receipt.expiryDate)} />
        {receipt.approvedAt && (
          <Field label="Approved On" value={fmtDate(receipt.approvedAt)} />
        )}
        {manager && (
          <Field
            label="Filed by"
            value={
              <span className="inline-flex items-center gap-2 min-w-0">
                <PersonAvatar
                  src={manager.photoUrl}
                  name={manager.name}
                  size={28}
                />
                <span className="flex flex-col gap-0.5 min-w-0">
                  <span className="truncate">{manager.name}</span>
                  {manager.code && (
                    <span className="text-[10px] font-mono tracking-wider text-[#5925DC] font-semibold">
                      {manager.code}
                    </span>
                  )}
                </span>
              </span>
            }
          />
        )}
        {approver && (
          <Field
            label="Approved by"
            value={
              <span className="inline-flex items-center gap-2 min-w-0">
                <PersonAvatar
                  src={approver.photoUrl}
                  name={approver.name}
                  size={28}
                />
                <span className="flex flex-col gap-0.5 min-w-0">
                  <span className="truncate">{approver.name}</span>
                  {approver.code && (
                    <span className="text-[10px] font-mono tracking-wider text-[#5925DC] font-semibold">
                      {approver.code}
                    </span>
                  )}
                </span>
              </span>
            }
          />
        )}
      </div>

      {/* Storage fee policy — resolved through the
          warehouse+commodity → warehouse → commodity → tenant-default chain. */}
      {policy && (
        <section className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold text-[#101828] flex items-center gap-2">
            <Building size={14} color="#667085" variant="Bold" />
            Storage fee policy
            {policy.scope && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#F4F3FF] text-[#5925DC] ring-1 ring-inset ring-[#E0DDFF]">
                {STORAGE_FEE_SCOPE_LABELS[policy.scope] ?? policy.scope}
              </span>
            )}
          </h4>
          <div className="rounded-xl border border-gray-100 bg-white p-3 grid grid-cols-2 gap-x-4 gap-y-3">
            <Field
              label="Rate"
              value={
                typeof policy.rate === "number"
                  ? `${formatMoney(policy.rate, policy.currency ?? "NGN")} ${
                      policy.feeType
                        ? (STORAGE_FEE_RATE_SUFFIX[policy.feeType] ?? "")
                        : ""
                    }`.trim()
                  : "—"
              }
            />
            <Field
              label="Billing"
              value={
                policy.billingFrequency
                  ? policy.billingFrequency.charAt(0).toUpperCase() +
                    policy.billingFrequency.slice(1).toLowerCase()
                  : "—"
              }
            />
            <Field
              label="Grace period"
              value={
                typeof policy.gracePeriodDays === "number"
                  ? `${policy.gracePeriodDays} day${
                      policy.gracePeriodDays === 1 ? "" : "s"
                    }`
                  : "—"
              }
            />
            <Field
              label="Late penalty"
              value={
                typeof policy.latePenaltyPct === "number"
                  ? `${policy.latePenaltyPct}%`
                  : "—"
              }
            />
          </div>
        </section>
      )}

      {/* Provenance — path to root */}
      {pathToRoot.length > 0 && (
        <section className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold text-[#101828]">
            Provenance (path to root)
          </h4>
          <div className="flex flex-col gap-2">
            {pathToRoot.map((p, i) => (
              <NodeRow key={p.id ?? i} node={p} onClick={onDrillDown} />
            ))}
          </div>
          {pathToRoot.length > 1 && (
            <span className="text-[11px] text-[#98A2B3]">
              Earliest receipt is at the top; click any to drill into it.
            </span>
          )}
        </section>
      )}

      {/* Descendants (this receipt was split / partially withdrawn) */}
      {descendants.length > 0 && (
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-[#101828]">
              Descendants
            </h4>
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums bg-[#F4F3FF] text-[#5925DC] ring-1 ring-inset ring-[#E0DDFF]">
              {descendants.length}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {descendants.map((c, i) => (
              <NodeRow key={c.id ?? i} node={c} onClick={onDrillDown} />
            ))}
          </div>
          <span className="text-[11px] text-[#98A2B3]">
            Receipts created when portions of this one were withdrawn, pledged
            or traded.
          </span>
        </section>
      )}

      {/* Timeline — every InventoryEvent against this receipt. */}
      {timeline.length > 0 && (
        <section className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold text-[#101828]">Timeline</h4>
          <ol className="relative ml-2 border-l border-gray-200 pl-4">
            {timeline.map((e, i) => (
              <li key={e.id ?? i} className="mb-4 last:mb-0">
                <span className="absolute -left-[5px] mt-1 h-2 w-2 rounded-full bg-[#4F46E5]" />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-[#101828]">
                    {prettyStatus(
                      e.eventType ?? e.txnType ?? e.status ?? "Event",
                    )}
                  </span>
                  <span className="text-xs text-[#667085]">
                    {fmtDate(e.occurredAt)}
                  </span>
                </div>
                {e.description && (
                  <p className="mt-0.5 text-xs text-[#667085]">
                    {e.description}
                  </p>
                )}
                {e.quantity != null && (
                  <p className="mt-0.5 text-xs text-[#667085]">
                    Quantity: {fmtQty(e.quantity, receipt.unit ?? undefined)}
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
      )}
    </motion.div>
  );
};

export const ReceiptDetailModal = ({
  receiptId,
  onClose,
}: ReceiptDetailModalProps) => {
  // Drill-down stack: each NodeRow click pushes the new id; Back pops. The
  // head of the stack is the receipt currently being shown. Empty stack →
  // we're on the originally-opened receipt.
  const [stack, setStack] = useState<string[]>([]);
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [pledgeOpen, setPledgeOpen] = useState(false);
  const { user } = useAuth();
  const isClient = user?.role === UserRole.CLIENT;

  // Reset the stack whenever the modal is opened against a different receipt.
  useEffect(() => {
    if (receiptId) setStack([]);
  }, [receiptId]);

  const activeId = stack.length > 0 ? stack[stack.length - 1] : receiptId;
  const { data, isLoading, isError } = useReceiptDetail(activeId);
  const encumbranceQuery = useReceiptEncumbrance(isClient ? activeId : null);
  const encumbrance = encumbranceQuery.data?.encumbrance;
  const canPledge = Number(encumbrance?.available ?? 0) > 0;
  const canRequestRelease = Number(encumbrance?.liened ?? 0) > 0;

  const drillDown = (id: string) => {
    if (!id || id === activeId) return;
    setStack((prev) => [...prev, id]);
  };

  const goBack = () => setStack((prev) => prev.slice(0, -1));

  const handleClose = () => {
    setStack([]);
    onClose();
  };

  const canGoBack = stack.length > 0;

  return (
    <Modal
      opened={!!receiptId}
      onClose={handleClose}
      centered
      size="lg"
      radius="lg"
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      transitionProps={{ transition: "pop", duration: 220 }}
      title={
        <div className="flex items-center gap-2">
          {canGoBack && (
            <button
              type="button"
              onClick={goBack}
              aria-label="Back to previous receipt"
              className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#475467] hover:bg-[#F4F3FF] hover:text-[#5925DC] transition-colors cursor-pointer"
            >
              <ArrowLeft size={14} color="currentColor" />
            </button>
          )}
          <span className="text-base font-semibold tracking-tight text-[#101828]">
            Receipt Details
          </span>
          {canGoBack && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#F4F3FF] text-[#5925DC] ring-1 ring-inset ring-[#E0DDFF]">
              Lineage · {stack.length + 1}
            </span>
          )}
        </div>
      }
      classNames={{
        body: "!pt-2 max-h-[80vh] overflow-y-auto",
        header: "!border-b !border-gray-100 !pb-3",
        content: "!shadow-[0_24px_60px_-20px_rgba(16,24,40,0.25)]",
      }}
    >
      {isLoading ? (
        <div className="flex flex-col gap-3 py-2">
          <Skeleton height={72} radius="md" />
          <Skeleton height={84} radius="md" />
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} height={40} radius="sm" />
            ))}
          </div>
        </div>
      ) : isError ? (
        <EmptyState
          tone="error"
          compact
          title="Couldn't load this receipt"
          description="The receipt details failed to load."
        />
      ) : data ? (
        <>
          <Body receipt={data} onDrillDown={drillDown} />

          {isClient && (
            <div className="mt-4 flex flex-col gap-4">
              <ReceiptEncumbrancePanel
                detail={encumbranceQuery.data}
                loading={encumbranceQuery.isLoading}
              />

              {(canPledge || canRequestRelease) && (
                <div className="sticky bottom-0 -mx-1 bg-white border-t border-gray-100 pt-3 pb-1 px-1 flex items-center justify-end gap-3">
                  {canRequestRelease && (
                    <button
                      type="button"
                      onClick={() => setReleaseOpen(true)}
                      className="shrink-0 px-4 py-2 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer"
                    >
                      Request Release
                    </button>
                  )}
                  {canPledge && (
                    <button
                      type="button"
                      onClick={() => setPledgeOpen(true)}
                      className="shrink-0 px-4 py-2 text-sm font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-lg cursor-pointer"
                    >
                      Pledge to Financier
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <EmptyState
          compact
          title="Receipt not found"
          description="We couldn't locate this receipt."
        />
      )}

      <RequestReleaseModal
        receiptId={activeId}
        opened={releaseOpen}
        onClose={() => setReleaseOpen(false)}
      />

      {activeId && (
        <PledgeModal
          opened={pledgeOpen}
          onClose={() => setPledgeOpen(false)}
          receiptId={activeId}
          receiptNumber={data?.receiptNumber}
          warehouseId={data?.warehouseId}
          encumbrance={encumbrance}
        />
      )}
    </Modal>
  );
};
