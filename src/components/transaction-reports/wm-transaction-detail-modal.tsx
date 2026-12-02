"use client";

import { Skeleton } from "@mantine/core";
import { Receipt21 } from "iconsax-reactjs";

import { useWmTransactionDetail } from "../../hooks/wm/use-wm-transaction-detail";
import {
  WmLedgerEntry,
  WmReceiptNode,
  WmTransactionDetail,
} from "../../api/types/wm";
import { EmptyState } from "../shared/empty-state";
import { DrawerShell } from "../shared/collateral-ui";
import { useDrawerContext } from "../providers/drawer-provider";
import { useDetailDrawer } from "../../hooks/use-detail-drawer";
import { StatusBadge } from "../ui/status-badge";
import { formatDate, formatDateTime, formatQtyUnit } from "../../lib/format";

interface Props {
  type: string | null;
  id: string | null;
  onClose: () => void;
}

const pretty = (raw?: string | null) =>
  (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());

const fmtDate = formatDateTime;

const qtyText = (q?: number | string | null, unit?: string | null) =>
  q == null ? "—" : formatQtyUnit(q, unit);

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
    <span className="break-words text-sm font-medium text-gray-900">
      {value}
    </span>
  </div>
);

const NodeRow = ({ node }: { node: WmReceiptNode }) => (
  <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2">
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

// Owner / warehouse derivation now lives inside resolveTxnView so the
// modal can pull values from any of root / record / receiptLineage in a
// single pass.

/**
 * The transaction-detail payload ships a layered envelope: most field
 * values can live on the root, in `record` (the actual transaction row
 * — withdrawal / loan / trade), or in `receiptLineage` (the focused
 * receipt). Older shapes also flattened things at the root. We walk all
 * three locations in order and return the first hit, so the modal renders
 * regardless of which shape comes back.
 */
const resolveTxnView = (txn: WmTransactionDetail) => {
  // `receiptLineage` is typed as an array but the live response ships it
  // as a single focused-receipt object. Tolerate both.
  const lineageObj =
    txn.receiptLineage && !Array.isArray(txn.receiptLineage)
      ? (txn.receiptLineage as unknown as Record<string, unknown>)
      : null;
  const record =
    (txn.record && typeof txn.record === "object"
      ? (txn.record as Record<string, unknown>)
      : null) ?? null;
  const root = txn as unknown as Record<string, unknown>;

  // Walk: root → record → receiptLineage. First non-nullish wins.
  const layers: (Record<string, unknown> | null)[] = [root, record, lineageObj];

  const pick = <T,>(...keys: string[]): T | undefined => {
    for (const layer of layers) {
      if (!layer) continue;
      for (const k of keys) {
        const v = layer[k];
        if (v !== null && v !== undefined && v !== "") return v as T;
      }
    }
    return undefined;
  };

  const prov = txn.provenance;
  const lineage: WmReceiptNode[] = Array.isArray(prov)
    ? prov
    : Array.isArray(prov?.pathToRoot)
    ? prov.pathToRoot
    : txn.pathToRoot ??
      (Array.isArray(txn.receiptLineage) ? txn.receiptLineage : undefined) ??
      txn.lineage ??
      (txn.receipt ? [txn.receipt] : []);

  // Ledger may be a flat array, or an object with `events` / `data`. Look
  // across all three known carriers (ledgerTrail / ledger / timeline) and
  // unwrap to a flat list.
  const ledgerCandidates: unknown[] = [
    txn.ledgerTrail,
    txn.ledger,
    txn.timeline,
    lineageObj?.timeline,
  ];
  let ledger: WmLedgerEntry[] = [];
  for (const c of ledgerCandidates) {
    if (Array.isArray(c)) {
      ledger = c as WmLedgerEntry[];
      break;
    }
    if (c && typeof c === "object") {
      const events = (c as { events?: unknown; data?: unknown }).events;
      const data = (c as { data?: unknown }).data;
      if (Array.isArray(events)) {
        ledger = events as WmLedgerEntry[];
        break;
      }
      if (Array.isArray(data)) {
        ledger = data as WmLedgerEntry[];
        break;
      }
    }
  }

  // Client display name from any of: root, record.client, lineage.owner.
  const recordClient = record?.client as
    | { firstName?: string; lastName?: string; name?: string }
    | null
    | undefined;
  const lineageOwner = lineageObj?.owner as
    | { firstName?: string; lastName?: string }
    | null
    | undefined;
  const ownerDisplay =
    txn.clientName ||
    txn.name ||
    recordClient?.name ||
    [recordClient?.firstName, recordClient?.lastName].filter(Boolean).join(" ") ||
    [txn.owner?.firstName, txn.owner?.lastName].filter(Boolean).join(" ") ||
    [lineageOwner?.firstName, lineageOwner?.lastName].filter(Boolean).join(" ") ||
    null;

  // Warehouse can be a string or `{ name, location }` at multiple layers.
  const warehouseRaw =
    txn.warehouse ??
    (record?.warehouse as unknown) ??
    (lineageObj?.warehouse as unknown);
  const warehouseDisplay =
    typeof warehouseRaw === "string"
      ? warehouseRaw
      : warehouseRaw && typeof warehouseRaw === "object"
      ? [
          (warehouseRaw as { name?: string }).name,
          (warehouseRaw as { location?: string }).location,
        ]
          .filter(Boolean)
          .join(" · ") || null
      : null;

  const firstStampedEntry = ledger.find((e) => e.occurredAt ?? e.createdAt);

  return {
    headerRef:
      pick<string>("receiptNumber", "reference", "transactionId") ?? txn.id,
    type: pick<string>("type"),
    statusForPill:
      pick<string>("status", "approvalStatus") ?? undefined,
    commodity:
      pick<string>("commodity", "commodityName") ?? null,
    quantity: pick<number | string>("quantity"),
    unit: pick<string>("unit"),
    amount: pick<number | string>("amount", "totalFee", "totalInterest"),
    receiptNumber: pick<string>("receiptNumber") ?? null,
    receiptId: pick<string>("receiptId") ?? null,
    group: pick<string>("group") ?? null,
    approvalStatus: pick<string>("approvalStatus") ?? null,
    // Only a real counterparty (trade buyer, loan financier) — never the
    // transaction's own reference, which the header already shows.
    counterparty: pick<string>("counterparty") ?? null,
    owner: ownerDisplay,
    warehouse: warehouseDisplay,
    date:
      pick<string>("date", "createdAt", "approvedAt", "requestedAt") ??
      firstStampedEntry?.occurredAt ??
      firstStampedEntry?.createdAt,
    originText:
      txn.origin?.sourceTxnType ?? txn.origin?.sourceEvent?.eventType ?? null,
    lineage,
    ledger,
    // Withdrawal-specific extras the modal can surface if present.
    reason: pick<string>("reason") ?? null,
    plannedDate: pick<string>("plannedDate") ?? null,
    storageFee: pick<number>("storageFee") ?? null,
    handlingFee: pick<number>("handlingFee") ?? null,
    currency: pick<string>("currency") ?? "NGN",
  };
};

const money = (v: number | string | null | undefined, currency: string) =>
  v == null || v === ""
    ? null
    : typeof v === "number"
      ? `${currency === "NGN" ? "₦" : ""}${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
      : String(v);

const Section = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <section className="flex flex-col gap-3">
    <h4 className="text-xs font-semibold uppercase tracking-[0.08em] text-gray-500">
      {title}
    </h4>
    {children}
  </section>
);

const FieldGrid = ({ children }: { children: React.ReactNode }) => (
  <div className="grid grid-cols-1 gap-x-6 gap-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-2">
    {children}
  </div>
);

/**
 * Full breakdown of one transaction: summary, parties, commodity, money,
 * receipt lineage and the ledger trail. Shared by the WM modal and the
 * tenant-admin drawer.
 */
export const TransactionDetailBody = ({ txn }: { txn: WmTransactionDetail }) => {
  const view = resolveTxnView(txn);
  const {
    headerRef,
    type,
    statusForPill,
    commodity,
    quantity,
    unit,
    amount,
    receiptNumber,
    receiptId,
    group,
    approvalStatus,
    counterparty,
    owner,
    warehouse,
    date,
    originText,
    lineage,
    ledger,
    reason,
    plannedDate,
    storageFee,
    handlingFee,
    currency,
  } = view;

  const fees =
    storageFee != null || handlingFee != null
      ? (storageFee ?? 0) + (handlingFee ?? 0)
      : null;
  const hasMoney = amount != null || storageFee != null || handlingFee != null;

  return (
    <div className="flex flex-col gap-6">
      {/* Summary */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-50 via-white to-gold-50 p-5 ring-1 ring-inset ring-brand-100">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700">
              <Receipt21 size={20} color="#fff" variant="Bold" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-gray-500">
                {type ? pretty(type) : "Transaction"}
              </p>
              <p className="break-all text-base font-semibold tracking-tight text-gray-900 tabular-nums">
                {headerRef}
              </p>
            </div>
          </div>
          <StatusPill status={statusForPill ?? txn.status} />
        </div>
        <div className="mt-4 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          {quantity != null && (
            <p className="text-2xl font-semibold tracking-tight text-gray-900 tabular-nums">
              {qtyText(quantity, unit)}
              {commodity && (
                <span className="ml-2 text-sm font-medium text-gray-500">
                  {commodity}
                </span>
              )}
            </p>
          )}
          <p className="text-sm text-gray-500">{fmtDate(date)}</p>
        </div>
      </div>

      <Section title="Parties & place">
        <FieldGrid>
          <Field label="Client" value={owner ?? "—"} />
          <Field label="Warehouse" value={warehouse ?? "—"} />
          {counterparty && <Field label="Counterparty" value={counterparty} />}
          {originText && <Field label="Origin" value={pretty(originText)} />}
        </FieldGrid>
      </Section>

      <Section title="Commodity & receipt">
        <FieldGrid>
          <Field label="Commodity" value={commodity ?? "—"} />
          <Field label="Quantity" value={qtyText(quantity, unit)} />
          <Field label="Receipt" value={receiptNumber ?? receiptId ?? "—"} />
          {group && <Field label="Receipt group" value={pretty(group)} />}
          {approvalStatus && (
            <Field label="Approval" value={<StatusBadge status={approvalStatus} />} />
          )}
          {plannedDate && (
            <Field label="Planned date" value={formatDate(plannedDate)} />
          )}
          {reason && <Field label="Reason" value={reason} />}
        </FieldGrid>
      </Section>

      {hasMoney && (
        <Section title="Fees & amounts">
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <dl className="divide-y divide-gray-100 text-sm">
              {amount != null && (
                <div className="flex justify-between px-4 py-3">
                  <dt className="text-gray-500">Amount</dt>
                  <dd className="font-medium tabular-nums text-gray-900">
                    {money(amount, currency)}
                  </dd>
                </div>
              )}
              {storageFee != null && (
                <div className="flex justify-between px-4 py-3">
                  <dt className="text-gray-500">Storage fee</dt>
                  <dd className="tabular-nums text-gray-900">
                    {money(storageFee, currency)}
                  </dd>
                </div>
              )}
              {handlingFee != null && (
                <div className="flex justify-between px-4 py-3">
                  <dt className="text-gray-500">Handling fee</dt>
                  <dd className="tabular-nums text-gray-900">
                    {money(handlingFee, currency)}
                  </dd>
                </div>
              )}
              {fees != null && (
                <div className="flex justify-between bg-gray-50 px-4 py-3">
                  <dt className="font-medium text-gray-700">Total fees</dt>
                  <dd className="font-semibold tabular-nums text-gray-900">
                    {money(fees, currency)}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </Section>
      )}

      {lineage.length > 0 && (
        <Section title="Receipt lineage">
          <div className="flex flex-col gap-2">
            {lineage.map((n, i) => (
              <div key={n.id ?? i} style={{ marginLeft: Math.min(i, 3) * 16 }}>
                <NodeRow node={n} />
              </div>
            ))}
          </div>
        </Section>
      )}

      {ledger.length > 0 && (
        <Section title="Ledger trail">
          <ol className="relative ml-2 border-l border-gray-200 pl-5">
            {ledger.map((e: WmLedgerEntry, i) => (
              <li key={e.id ?? i} className="relative mb-5 last:mb-0">
                <span className="absolute -left-[25px] top-1 h-3 w-3 rounded-full border-2 border-white bg-brand-600 ring-2 ring-brand-100" />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-gray-900">
                    {pretty(
                      e.eventType ??
                        e.txnType ??
                        e.action ??
                        e.type ??
                        e.status ??
                        "Event"
                    )}
                  </span>
                  <span className="shrink-0 text-xs text-gray-500">
                    {fmtDate(e.occurredAt ?? e.createdAt ?? e.timestamp)}
                  </span>
                </div>
                {(e.description ?? e.message) && (
                  <p className="mt-0.5 text-xs text-gray-500">
                    {e.description ?? e.message}
                  </p>
                )}
                <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-gray-500">
                  {e.quantity != null && (
                    <span>
                      Quantity{" "}
                      {typeof e.quantity === "number"
                        ? e.quantity.toLocaleString()
                        : e.quantity}
                    </span>
                  )}
                  {e.actor && (
                    <span>
                      by {e.actor}
                      {e.actorRole ? ` (${pretty(e.actorRole)})` : ""}
                    </span>
                  )}
                </p>
              </li>
            ))}
          </ol>
        </Section>
      )}
    </div>
  );
};

/** Loading placeholder matching the detail body's layout. */
export const TransactionDetailSkeleton = () => (
  <div className="flex flex-col gap-4">
    <Skeleton height={120} radius="lg" />
    <div className="grid grid-cols-2 gap-3">
      {Array.from({ length: 6 }).map((_, idx) => (
        <Skeleton key={idx} height={40} radius="sm" />
      ))}
    </div>
    <Skeleton height={160} radius="md" />
  </div>
);

/** A transaction's details, as the shared drawer shows them. */
const WmTransactionDetailPanel = ({
  type,
  id,
}: {
  type: Props["type"];
  id: string;
}) => {
  const { closeDrawer } = useDrawerContext();
  const { data, isLoading, isError } = useWmTransactionDetail(type, id);

  return (
    <DrawerShell
      eyebrow="Transaction"
      title="Transaction details"
      subtitle="Who, what and when, with the receipt it moved"
      icon={null}
      onClose={closeDrawer}
    >
      {isLoading ? (
        <TransactionDetailSkeleton />
      ) : isError ? (
        <EmptyState
          tone="error"
          compact
          title="Couldn't load this transaction"
          description="The transaction details failed to load."
        />
      ) : data && Object.keys(data).length > 0 ? (
        <TransactionDetailBody txn={data} />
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

/** Shows a transaction's details in the shared drawer while `id` is set;
 *  closing it calls `onClose`. */
export const WmTransactionDetailDrawer = ({ type, id, onClose }: Props) => {
  const key = id ? `${type ?? ""}:${id}` : null;
  useDetailDrawer(
    key,
    () => ({
      title: "Transaction details",
      size: "lg",
      component: id ? (
        <WmTransactionDetailPanel key={key ?? undefined} type={type} id={id} />
      ) : null,
    }),
    onClose,
  );
  return null;
};
