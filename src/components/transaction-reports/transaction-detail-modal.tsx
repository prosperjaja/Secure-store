"use client";

import { Skeleton } from "@mantine/core";
import clsx from "clsx";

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
import { DrawerShell } from "../shared/collateral-ui";
import { useDrawerContext } from "../providers/drawer-provider";
import { useDetailDrawer } from "../../hooks/use-detail-drawer";
import { StatusBadge } from "../ui/status-badge";
import {
  formatDate,
  formatDateTime,
  formatQty,
  formatQtyUnit,
  formatUnit,
  formatUnitSingular,
} from "../../lib/format";
import { useAuth } from "../../contexts/auth-context";
import { getRoleDisplayName } from "../../types/auth";

interface TransactionDetailModalProps {
  type: string | null;
  transactionId: string | null;
  onClose: () => void;
}

const humanize = (raw?: string | null) =>
  (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());

const fmtQty = (qty?: number | string | null, unit?: string | null) =>
  qty == null ? "—" : formatQtyUnit(qty, unit);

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

const Field = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex min-w-0 flex-col gap-1">
    <dt className="text-xs text-gray-500">{label}</dt>
    <dd className="break-words text-sm font-medium text-gray-900">{value}</dd>
  </div>
);

const Section = ({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <section className="flex flex-col gap-3 border-t border-gray-100 pt-5">
    <div className="flex items-center justify-between gap-3">
      <h4 className="text-sm font-semibold text-gray-900">{title}</h4>
      {aside}
    </div>
    {children}
  </section>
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
      "flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5",
      highlight ? "border-brand-200 bg-brand-25" : "border-gray-200 bg-white"
    )}
  >
    <div className="flex min-w-0 flex-col">
      <span className="truncate text-sm font-medium text-gray-900 tabular-nums">
        {node.receiptNumber ?? node.id ?? "—"}
      </span>
      <span className="truncate text-xs text-gray-500">
        {[node.commodity ?? node.commodityName, fmtQty(node.quantity, node.unit)]
          .filter((v): v is string => Boolean(v) && v !== "—")
          .join(" · ") || "—"}
      </span>
    </div>
    <StatusBadge status={node.status} />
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
  // Headline is the transaction quantity; the receipt's full balance sits
  // underneath for partial-withdrawal context.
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
    <div className="grid grid-cols-1 divide-y divide-gray-100 rounded-lg border border-gray-200 bg-gray-50 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
      <div className="flex flex-col gap-0.5 p-4">
        <span className="text-xs text-gray-500">
          {humanize(type) || "Transaction"} quantity
        </span>
        <span className="flex items-baseline gap-1.5">
          <span className="text-2xl font-semibold tracking-tight text-gray-900 tabular-nums">
            {Number.isFinite(txnQty) ? formatQty(txnQty) : "—"}
          </span>
          {u && <span className="text-sm text-gray-500">{u}</span>}
        </span>
        {receiptQty !== null && Number.isFinite(receiptQty) && (
          <span className="text-xs text-gray-500 tabular-nums">
            of {formatQty(receiptQty)}
            {u ? ` ${u}` : ""} on the receipt
          </span>
        )}
      </div>
      {typeof record.totalFee === "number" && (
        <div className="flex flex-col gap-0.5 p-4">
          <span className="text-xs text-gray-500">Total fee</span>
          <span className="text-2xl font-semibold tracking-tight text-gray-900 tabular-nums">
            {formatMoney(record.totalFee, record.currency ?? "NGN")}
          </span>
        </div>
      )}
      {typeof record.totalPrice === "number" && (
        <div className="flex flex-col gap-0.5 p-4">
          <span className="text-xs text-gray-500">Trade value</span>
          <span className="text-2xl font-semibold tracking-tight text-gray-900 tabular-nums">
            {formatMoney(record.totalPrice, "NGN")}
          </span>
          {typeof record.pricePerUnit === "number" && (
            <span className="text-xs text-gray-500 tabular-nums">
              {formatMoney(record.pricePerUnit, "NGN")}
              {u ? ` per ${formatUnitSingular(unit)}` : ""}
            </span>
          )}
        </div>
      )}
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

  return (
    <Section
      title={`Receipt ${receipt.receiptNumber ?? receipt.id ?? ""}`.trim()}
      aside={<StatusBadge status={receipt.approvalStatus ?? receipt.status} />}
    >
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Commodity"
          value={
            <span className="flex flex-col">
              <span>{commodity?.name ?? "—"}</span>
              {commodity?.code && (
                <span className="text-xs font-normal text-gray-500">
                  {commodity.code}
                </span>
              )}
            </span>
          }
        />
        <Field
          label="Warehouse"
          value={
            <span className="flex flex-col">
              <span>{warehouse?.name ?? "—"}</span>
              {warehouse?.location && (
                <span className="text-xs font-normal text-gray-500">
                  {warehouse.location}
                </span>
              )}
            </span>
          }
        />
        <Field
          label="Balance"
          value={
            <span className="tabular-nums">
              {fmtQty(receipt.quantity, commodity?.unitOfMeasure)}
            </span>
          }
        />
        {receipt.grade != null && receipt.grade !== "" && (
          <Field label="Grade" value={String(receipt.grade)} />
        )}
        <Field label="Deposited" value={formatDate(receipt.dateOfDeposit)} />
        <Field label="Expires" value={formatDate(receipt.expiryDate)} />
        {commodity?.gradingLogic && (
          <Field
            label="Grading"
            value={`${humanize(commodity.gradingLogic)}${
              typeof commodity.numberOfGrades === "number"
                ? ` · ${commodity.numberOfGrades} grades`
                : ""
            }`}
          />
        )}
      </dl>
    </Section>
  );
};

const FeesPanel = ({ record }: { record: MeTransactionRecord }) => {
  const currency = record.currency ?? "NGN";
  const rows: { label: string; amount: number }[] = [];
  if (typeof record.storageFee === "number")
    rows.push({ label: "Storage fee", amount: record.storageFee });
  if (typeof record.handlingFee === "number")
    rows.push({ label: "Handling fee", amount: record.handlingFee });

  if (rows.length === 0 && typeof record.totalFee !== "number") return null;

  return (
    <Section
      title="Fees"
      aside={<span className="text-xs text-gray-500">{currency}</span>}
    >
      <dl className="flex flex-col divide-y divide-gray-100 rounded-lg border border-gray-200">
        {rows.map((r) => (
          <div
            key={r.label}
            className="flex items-center justify-between px-4 py-2.5 text-sm"
          >
            <dt className="text-gray-600">{r.label}</dt>
            <dd className="font-medium text-gray-900 tabular-nums">
              {formatMoney(r.amount, currency)}
            </dd>
          </div>
        ))}
        {typeof record.totalFee === "number" && (
          <div className="flex items-center justify-between bg-gray-50 px-4 py-2.5">
            <dt className="text-sm font-semibold text-gray-900">Total</dt>
            <dd className="text-sm font-semibold text-gray-900 tabular-nums">
              {formatMoney(record.totalFee, currency)}
            </dd>
          </div>
        )}
      </dl>
      {record.feesBilledAt && (
        <span className="text-xs text-gray-500">
          Billed {formatDateTime(record.feesBilledAt)}
        </span>
      )}
    </Section>
  );
};

const ApprovalPanel = ({ record }: { record: MeTransactionRecord }) => {
  const approved = Boolean(record.approvedAt || record.approvedById);
  const rejected = Boolean(record.rejectionReason);
  if (!approved && !rejected) return null;

  return (
    <div
      className={clsx(
        "flex flex-col gap-0.5 rounded-lg border px-4 py-3",
        rejected
          ? "border-danger-200 bg-danger-50"
          : "border-success-200 bg-success-50"
      )}
    >
      <span
        className={clsx(
          "text-sm font-medium",
          rejected ? "text-danger-700" : "text-success-700"
        )}
      >
        {rejected ? "Rejected" : "Approved"}
      </span>
      <span className="text-sm text-gray-600">
        {rejected
          ? record.rejectionReason
          : record.approvedAt
            ? formatDateTime(record.approvedAt)
            : "Approval recorded"}
      </span>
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
    <Section title="Provenance">
      <div className="flex flex-col gap-2">
        {path.map((p, i) => (
          <NodeRow key={p.id ?? i} node={p} highlight={p.id === focusedId} />
        ))}
      </div>
      {lineage.origin?.sourceEvent?.eventType && (
        <span className="text-xs text-gray-500">
          Origin: {humanize(lineage.origin.sourceEvent.eventType)}
        </span>
      )}
    </Section>
  );
};

const Descendants = ({ lineage }: { lineage: MeReceiptLineage }) => {
  const list = lineage.descendants ?? [];
  if (list.length === 0) return null;
  return (
    <Section
      title="Descendants"
      aside={
        <span className="text-xs text-gray-500 tabular-nums">{list.length}</span>
      }
    >
      <div className="flex flex-col gap-2">
        {list.map((c, i) => (
          <NodeRow key={c.id ?? i} node={c} />
        ))}
      </div>
    </Section>
  );
};

const Timeline = ({ events }: { events: MeLedgerEntry[] }) => {
  if (events.length === 0) return null;
  return (
    <Section title="Timeline">
      <ol className="relative ml-1 border-l border-gray-200 pl-4">
        {events.map((e, i) => (
          <li key={e.id ?? i} className="relative mb-4 last:mb-0">
            <span
              aria-hidden
              className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-brand-600 ring-2 ring-white"
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-gray-900">
                {humanize(
                  e.eventType ?? e.txnType ?? e.action ?? e.status ?? "Event"
                )}
              </span>
              <span className="shrink-0 text-xs text-gray-500">
                {formatDateTime(e.occurredAt ?? e.createdAt ?? e.timestamp)}
              </span>
            </div>
            {(e.description ?? e.message) && (
              <p className="mt-0.5 text-xs text-gray-500">
                {e.description ?? e.message}
              </p>
            )}
            {e.quantity != null && (
              <p className="mt-0.5 text-xs text-gray-500 tabular-nums">
                Quantity {fmtQty(e.quantity)}
              </p>
            )}
            {(e.actor || e.actorRole) && (
              <p className="mt-0.5 text-xs text-gray-400">
                {[e.actor, e.actorRole && getRoleDisplayName(e.actorRole)]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
          </li>
        ))}
      </ol>
    </Section>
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
  const record = detail.record ?? null;
  const lines = Array.isArray(record?.lines) ? record.lines : [];
  // A release request spans lines; the first line's receipt stands in.
  const receipt = record?.receipt ?? lines[0]?.receipt ?? null;
  const lineage = detail.receiptLineage ?? null;
  const type = String(detail.type ?? "").toUpperCase();

  // Pledges and release requests have no reference of their own: the
  // receipt names them. Never show the raw id.
  const reference =
    record?.reference ??
    receipt?.receiptNumber ??
    lineage?.receiptNumber ??
    (fallbackId && !/^[0-9a-f-]{36}$/i.test(fallbackId) ? fallbackId : "—");
  const status = record?.status ?? null;
  const bank = record?.financierOrg?.name ?? null;
  // A trade record carries the seller's receipt. Each side sees only its
  // own (`receiptLineage`), so the buyer doesn't get the seller's panel.
  const { user } = useAuth();
  const tradeSide =
    type === "TRADE" && record
      ? record.buyerId && record.buyerId === user?.id
        ? "Bought"
        : record.sellerId && record.sellerId === user?.id
          ? "Sold"
          : null
      : null;
  const ownReceipt = tradeSide === "Bought" ? null : receipt;

  // Prefer transaction-level ledger trail; fall back to the receipt-level
  // timeline embedded inside lineage (this is what the backend currently
  // populates for WITHDRAWAL detail).
  const events: MeLedgerEntry[] =
    (Array.isArray(detail.ledgerTrail) && detail.ledgerTrail.length > 0
      ? detail.ledgerTrail
      : lineage?.timeline) ?? [];

  // Unit to use for quantity display: prefer the receipt-embedded unit,
  // fall back to the record's (pledges) or lineage.unit.
  const unit =
    receipt?.commodity?.unitOfMeasure ?? record?.unit ?? lineage?.unit ?? null;
  // A release request's quantity is its lines added up.
  const heroRecord =
    record && type === "RELEASE" && record.quantity == null
      ? {
          ...record,
          quantity: lines.reduce((n, l) => n + Number(l.quantity ?? 0), 0),
        }
      : record;

  const owner = lineage ? ownerName(lineage.owner) : null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-xs text-gray-500">
            {humanize(detail.type) || "Transaction"} reference
          </span>
          <span className="break-all text-base font-semibold text-gray-900 tabular-nums">
            {reference}
          </span>
          <span className="text-xs text-gray-500">
            {record?.createdAt && `Created ${formatDateTime(record.createdAt)}`}
            {record?.updatedAt &&
              record.updatedAt !== record.createdAt &&
              ` · Updated ${formatDateTime(record.updatedAt)}`}
          </span>
        </div>
        {status && <StatusBadge status={status} />}
      </div>

      {heroRecord && (
        <HeroAmount
          type={type === "RELEASE" ? "Release" : (detail.type ?? "")}
          record={heroRecord}
          receipt={type === "RELEASE" ? null : ownReceipt}
          unit={unit}
        />
      )}

      {bank && (
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label={type === "RELEASE" ? "Release requested from" : "Pledged to"}
            value={bank}
          />
          {record?.expiresAt && type === "PLEDGE" && (
            <Field label="Offer expires" value={formatDateTime(record.expiresAt)} />
          )}
        </dl>
      )}

      {type === "RELEASE" && lines.length > 0 && (
        <Section title="Liens in this request">
          <ul className="flex flex-col divide-y divide-gray-100 rounded-lg border border-gray-200">
            {lines.map((l, i) => (
              <li
                key={l.id ?? i}
                className="flex items-center justify-between gap-3 px-3 py-2.5"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium text-gray-900 tabular-nums">
                    {l.receipt?.receiptNumber ?? "Receipt"}
                  </span>
                  <span className="truncate text-xs text-gray-500">
                    {l.receipt?.commodity?.name ?? ""}
                  </span>
                </div>
                <span className="shrink-0 text-sm font-medium text-gray-900 tabular-nums">
                  {fmtQty(l.quantity, l.receipt?.commodity?.unitOfMeasure ?? unit)}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {record && <ApprovalPanel record={record} />}

      {(record?.reason || record?.plannedDate || owner) && (
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {owner && <Field label="Owner" value={owner} />}
          {record?.plannedDate && (
            <Field label="Planned date" value={formatDate(record.plannedDate)} />
          )}
          {record?.reason && (
            <div className="sm:col-span-2">
              <Field label="Reason" value={record.reason} />
            </div>
          )}
        </dl>
      )}

      {tradeSide && (
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Your side"
            value={
              tradeSide === "Bought"
                ? "You bought this lot. It's now on a receipt of your own."
                : "You sold this lot."
            }
          />
        </dl>
      )}

      {ownReceipt && <ReceiptPanel receipt={ownReceipt} />}
      {record && <FeesPanel record={record} />}
      {lineage && (
        <Provenance lineage={lineage} focusedId={lineage.id ?? receipt?.id} />
      )}
      {lineage && <Descendants lineage={lineage} />}
      {events.length > 0 && <Timeline events={events} />}
    </div>
  );
};

/** A transaction's details, as the shared drawer shows them. */
const TransactionDetailPanel = ({
  type,
  transactionId,
}: {
  type: NonNullable<TransactionDetailModalProps["type"]>;
  transactionId: string;
}) => {
  const { closeDrawer } = useDrawerContext();
  const { data, isLoading, isError } = useMeTransactionDetail(
    type,
    transactionId
  );

  return (
    <DrawerShell
      eyebrow="Transaction"
      title="Transaction details"
      subtitle="Amounts, the receipt involved and its history"
      icon={null}
      onClose={closeDrawer}
    >
      {isLoading ? (
        <div className="flex flex-col gap-3">
          <Skeleton height={48} radius="md" />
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
        <Body detail={data} fallbackId={transactionId} />
      ) : (
        <EmptyState
          compact
          title="Transaction not found"
          description="We couldn't locate this transaction."
        />
      )}
    </DrawerShell>
  );
};

/** Shows a transaction's details in the shared drawer while one is
 *  chosen; closing it calls `onClose`. */
export const TransactionDetailDrawer = ({
  type,
  transactionId,
  onClose,
}: TransactionDetailModalProps) => {
  const key = type && transactionId ? `${type}:${transactionId}` : null;
  useDetailDrawer(
    key,
    () => ({
      title: "Transaction details",
      size: "lg",
      component:
        type && transactionId ? (
          <TransactionDetailPanel
            key={key ?? undefined}
            type={type}
            transactionId={transactionId}
          />
        ) : null,
    }),
    onClose,
  );
  return null;
};
