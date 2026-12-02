"use client";

import { useState } from "react";
import { Skeleton } from "@mantine/core";
import clsx from "clsx";
import { ArrowRight2 } from "iconsax-reactjs";

import { useReceiptDetail } from "../../hooks/receipts/use-receipt-detail";
import {
  ReceiptDetail,
  ReceiptLineageNode,
  ReceiptManagerRef,
  ReceiptTimelineEntry,
} from "../../api/types/receipts";
import { useAuth } from "../../contexts/auth-context";
import { useReceiptEncumbrance } from "../../hooks/collateral/use-receipt-encumbrance";
import { UserRole, getRoleDisplayName } from "../../types/auth";
import { EmptyState } from "../shared/empty-state";
import { DrawerShell } from "../shared/collateral-ui";
import { useDrawerContext } from "../providers/drawer-provider";
import { useDetailDrawer } from "../../hooks/use-detail-drawer";
import { PersonAvatar } from "../shared/person-avatar";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { gray } from "../ui/tokens";
import {
  formatDate,
  formatQty,
  formatQtyUnit,
  formatUnit,
} from "../../lib/format";
import { parseNumberInput } from "../../lib/number-input";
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

const humanize = (raw?: string | null) =>
  (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());

const fmtQty = (qty?: number | string | null, unit?: string | null) =>
  qty == null ? "—" : formatQtyUnit(qty, unit);

/**
 * Available and withdrawn as the backend counts stock (FLOW-05): goods are
 * available while their receipt is ACTIVE and withdrawn once it's
 * WITHDRAWN, so held or traded goods are neither. The detail endpoint
 * sends neither figure. A split receipt's goods sit in its children, but
 * only direct children are sent, so if one was split again the figures
 * are unknown (null).
 */
const quantityBreakdown = (receipt: ReceiptDetail) => {
  const total = parseNumberInput(receipt.quantity);
  const isSplit = (receipt.status ?? "").toUpperCase() === "SPLIT";
  const nodes: ReceiptLineageNode[] = isSplit
    ? (receipt.descendants ?? receipt.childReceipts ?? [])
    : [receipt];
  const parts = nodes.map((n) => ({
    status: (n.status ?? "").toUpperCase(),
    qty: parseNumberInput(n.quantity),
  }));
  const known =
    parts.length > 0 &&
    parts.every((p) => p.qty !== null && p.status !== "SPLIT");
  const sum = (status: string) =>
    known
      ? parts
          .filter((p) => p.status === status)
          .reduce((acc, p) => acc + (p.qty ?? 0), 0)
      : null;
  return { total, available: sum("ACTIVE"), withdrawn: sum("WITHDRAWN") };
};

const Field = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-1">
    <dt className="text-xs text-gray-500">{label}</dt>
    <dd className="text-sm font-medium text-gray-900">{value}</dd>
  </div>
);

const SectionTitle = ({
  children,
  count,
}: {
  children: React.ReactNode;
  count?: number;
}) => (
  <div className="flex items-baseline gap-2">
    <h4 className="text-sm font-semibold text-gray-900">{children}</h4>
    {typeof count === "number" && (
      <span className="text-xs text-gray-500 tabular-nums">{count}</span>
    )}
  </div>
);

const lineageReceiptNo = (n?: ReceiptLineageNode | null) =>
  n?.receiptNumber ?? n?.id ?? "—";

const NodeRow = ({
  node,
  unit,
  onClick,
}: {
  node: ReceiptLineageNode;
  unit?: string | null;
  onClick?: (id: string) => void;
}) => {
  // Quantities arrive as Decimal strings, without a unit; every receipt in
  // a tree shares the commodity, so the open receipt's unit applies.
  const total = parseNumberInput(node.quantity);
  const u = formatUnit(node.unit ?? unit);

  const meta: string[] = [];
  if (node.commodityName || node.commodity) {
    meta.push((node.commodityName ?? node.commodity) as string);
  }
  if (total !== null) meta.push(`${formatQty(total)}${u ? ` ${u}` : ""}`);
  if (node.grade != null && node.grade !== "") {
    // Receipts store the scorer's label ("Grade 2"); older ones a number.
    const grade = String(node.grade);
    meta.push(/^grade\b/i.test(grade) ? grade : `Grade ${grade}`);
  }
  if (node.warehouseName) meta.push(node.warehouseName);
  if (node.dateOfDeposit) meta.push(formatDate(node.dateOfDeposit));

  const clickable = Boolean(onClick && node.id);
  const handle = () => {
    if (clickable && node.id) onClick?.(node.id);
  };

  const content = (
    <>
      <div className="flex min-w-0 flex-col gap-0.5 text-left">
        <span className="text-sm font-medium text-gray-900 tabular-nums">
          {lineageReceiptNo(node)}
        </span>
        <span className="truncate text-xs text-gray-500">
          {meta.length > 0 ? meta.join(" · ") : "—"}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <StatusBadge status={node.status} />
        {clickable && <ArrowRight2 size={14} color={gray[400]} />}
      </div>
    </>
  );

  const base =
    "flex w-full items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2.5";

  return clickable ? (
    <button
      type="button"
      onClick={handle}
      className={clsx(
        base,
        "transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30"
      )}
    >
      {content}
    </button>
  ) : (
    <div className={base}>{content}</div>
  );
};

const PersonField = ({ label, person }: { label: string; person: PersonLabel }) => (
  <Field
    label={label}
    value={
      <span className="inline-flex min-w-0 items-center gap-2">
        <PersonAvatar src={person.photoUrl} name={person.name} size={24} />
        <span className="flex min-w-0 flex-col">
          <span className="truncate">{person.name}</span>
          {person.code && (
            <span className="text-xs font-normal text-gray-500 tabular-nums">
              {person.code}
            </span>
          )}
        </span>
      </span>
    }
  />
);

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
  const { total, available, withdrawn } = quantityBreakdown(receipt);

  // BE persists both `grade` (human-confirmed) and `computedGrade` (scorer
  // output). Only show the parenthetical when they diverge.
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

  // Prefer provenance.pathToRoot; fall back to the legacy parentReceipt.
  const pathToRoot =
    receipt.provenance?.pathToRoot ??
    (receipt.parentReceipt ? [receipt.parentReceipt] : []);
  const descendants = receipt.descendants ?? receipt.childReceipts ?? [];
  const timeline: ReceiptTimelineEntry[] = receipt.timeline ?? [];

  const request = receipt.request ?? null;
  const policy = receipt.storageFeePolicy ?? null;
  const unit = receipt.unit ?? undefined;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-gray-500">Receipt number</span>
          <span className="text-lg font-semibold tracking-tight text-gray-900 tabular-nums">
            {receipt.receiptNumber}
          </span>
        </div>
        <StatusBadge status={receipt.status} />
      </div>

      {/* Quantity strip: total / available / withdrawn */}
      {(typeof total === "number" || available !== null) && (
        <div className="grid grid-cols-3 divide-x divide-gray-100 rounded-lg border border-gray-200">
          {[
            { label: "Total", value: fmtQty(total, unit) },
            {
              label: "Available",
              value: available !== null ? fmtQty(available, unit) : "—",
            },
            {
              label: "Withdrawn",
              value: withdrawn !== null ? fmtQty(withdrawn, unit) : "—",
            },
          ].map((q) => (
            <div key={q.label} className="flex min-w-0 flex-col gap-0.5 p-3 sm:p-4">
              <span className="text-xs text-gray-500">{q.label}</span>
              <span className="truncate text-sm font-semibold text-gray-900 tabular-nums sm:text-base">
                {q.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Active request, only on HELD_* rows: why the receipt is held and
          what stage that request is at. */}
      {request && (
        <section className="flex flex-col gap-2 rounded-lg border border-warning-200 bg-warning-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col">
              <span className="text-xs text-warning-700">Currently held by</span>
              <span className="text-sm font-semibold text-gray-900">
                {humanize(request.kind)}
                {request.reference ? ` · ${request.reference}` : ""}
              </span>
            </div>
            {request.status && <StatusBadge status={request.status} />}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600 tabular-nums">
            {request.quantity != null && (
              <span>Quantity {fmtQty(request.quantity, unit)}</span>
            )}
            {typeof request.amount === "number" && (
              <span>
                Amount {formatMoney(request.amount, request.currency ?? "NGN")}
              </span>
            )}
            {request.requestedAt && (
              <span>Requested {formatDate(request.requestedAt)}</span>
            )}
          </div>
        </section>
      )}

      {/* Commodity, grade, warehouse, dates and the audit signature lines. */}
      <dl className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
        <Field label="Commodity" value={commodity} />
        {gradeLabel && <Field label="Grade" value={gradeLabel} />}
        {warehouse && <Field label="Warehouse" value={warehouse} />}
        {receipt.approvalStatus && (
          <Field label="Approval" value={humanize(receipt.approvalStatus)} />
        )}
        <Field
          label="Deposited"
          value={formatDate(receipt.dateOfDeposit ?? receipt.depositDate)}
        />
        <Field label="Expires" value={formatDate(receipt.expiryDate)} />
        {receipt.approvedAt && (
          <Field label="Approved on" value={formatDate(receipt.approvedAt)} />
        )}
        {manager && <PersonField label="Filed by" person={manager} />}
        {approver && <PersonField label="Approved by" person={approver} />}
      </dl>

      {/* Storage fee policy, resolved through the
          warehouse+commodity → warehouse → commodity → tenant-default chain. */}
      {policy && (
        <section className="flex flex-col gap-2 border-t border-gray-100 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-semibold text-gray-900">
              Storage fee policy
            </h4>
            {policy.scope && (
              <StatusBadge
                tone="brand"
                label={STORAGE_FEE_SCOPE_LABELS[policy.scope] ?? policy.scope}
              />
            )}
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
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
              value={policy.billingFrequency ? humanize(policy.billingFrequency) : "—"}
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
          </dl>
        </section>
      )}

      {pathToRoot.length > 0 && (
        <section className="flex flex-col gap-2 border-t border-gray-100 pt-5">
          <SectionTitle>Provenance</SectionTitle>
          <div className="flex flex-col gap-2">
            {pathToRoot.map((p, i) => (
              <NodeRow
                key={p.id ?? i}
                node={p}
                unit={unit}
                onClick={onDrillDown}
              />
            ))}
          </div>
          {pathToRoot.length > 1 && (
            <span className="text-xs text-gray-500">
              The original receipt is at the top. Select any receipt to open it.
            </span>
          )}
        </section>
      )}

      {descendants.length > 0 && (
        <section className="flex flex-col gap-2 border-t border-gray-100 pt-5">
          <SectionTitle count={descendants.length}>Descendants</SectionTitle>
          <div className="flex flex-col gap-2">
            {descendants.map((c, i) => (
              <NodeRow
                key={c.id ?? i}
                node={c}
                unit={unit}
                onClick={onDrillDown}
              />
            ))}
          </div>
          <span className="text-xs text-gray-500">
            Receipts created when portions of this one were withdrawn, pledged
            or traded.
          </span>
        </section>
      )}

      {/* Every inventory event against this receipt. */}
      {timeline.length > 0 && (
        <section className="flex flex-col gap-3 border-t border-gray-100 pt-5">
          <SectionTitle>Timeline</SectionTitle>
          <ol className="relative ml-1 border-l border-gray-200 pl-4">
            {timeline.map((e, i) => (
              <li key={e.id ?? i} className="relative mb-4 last:mb-0">
                <span
                  aria-hidden
                  className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-brand-600 ring-2 ring-white"
                />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-gray-900">
                    {humanize(e.eventType ?? e.txnType ?? e.status ?? "Event")}
                  </span>
                  <span className="shrink-0 text-xs text-gray-500">
                    {formatDate(e.occurredAt)}
                  </span>
                </div>
                {e.description && (
                  <p className="mt-0.5 text-xs text-gray-500">{e.description}</p>
                )}
                {e.quantity != null && (
                  <p className="mt-0.5 text-xs text-gray-500 tabular-nums">
                    Quantity {fmtQty(e.quantity, unit)}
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
        </section>
      )}
    </div>
  );
};

/** A receipt's details, as the shared drawer shows them. */
const ReceiptDetailPanel = ({ receiptId }: { receiptId: string }) => {
  const { closeDrawer } = useDrawerContext();
  // Drill-down stack: each NodeRow click pushes the new id; Back pops. The
  // head of the stack is the receipt on screen. Empty stack → the receipt
  // that was originally opened.
  const [stack, setStack] = useState<string[]>([]);
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [pledgeOpen, setPledgeOpen] = useState(false);
  const { user } = useAuth();
  const isClient = user?.role === UserRole.CLIENT;

  const activeId = stack.length > 0 ? stack[stack.length - 1] : receiptId;
  const { data, isLoading, isError } = useReceiptDetail(activeId);
  const encumbranceQuery = useReceiptEncumbrance(isClient ? activeId : null);
  const encumbrance = encumbranceQuery.data?.encumbrance;
  // The encumbrance covers the whole lot, but a pledge must come from an
  // active, approved receipt, and at most what that receipt itself holds
  // (batch 2C: RECEIPT_NOT_PLEDGEABLE, INSUFFICIENT_AVAILABLE_VOLUME).
  const lotAvailable = Number(encumbrance?.available ?? 0);
  const pledgeable =
    String(data?.status ?? "").toUpperCase() === "ACTIVE" &&
    ["", "APPROVED"].includes(String(data?.approvalStatus ?? "").toUpperCase());
  const ownQuantity = Number(data?.quantity ?? NaN);
  const pledgeMax = pledgeable
    ? Math.min(lotAvailable, Number.isFinite(ownQuantity) ? ownQuantity : lotAvailable)
    : 0;
  const canPledge = pledgeMax > 0;
  const pledgeElsewhere = !pledgeable && lotAvailable > 0;
  const canRequestRelease = Number(encumbrance?.liened ?? 0) > 0;

  const drillDown = (id: string) => {
    if (!id || id === activeId) return;
    setStack((prev) => [...prev, id]);
  };

  const goBack = () => setStack((prev) => prev.slice(0, -1));
  const canGoBack = stack.length > 0;
  const showActions = Boolean(data) && isClient && (canPledge || canRequestRelease);

  return (
    <DrawerShell
      eyebrow="Warehouse receipt"
      title="Receipt details"
      subtitle={
        canGoBack
          ? `Linked receipt · ${stack.length + 1} levels deep`
          : "Quantities, holds, lineage and history"
      }
      icon={null}
      onClose={closeDrawer}
      onBack={canGoBack ? goBack : undefined}
      backLabel="Back to previous receipt"
      footer={
        showActions ? (
          <>
            {canRequestRelease && (
              <Button variant="default" onClick={() => setReleaseOpen(true)}>
                Request release
              </Button>
            )}
            {canPledge && (
              <Button variant="primary" onClick={() => setPledgeOpen(true)}>
                Pledge to financier
              </Button>
            )}
          </>
        ) : undefined
      }
    >
      {isLoading ? (
        <div className="flex flex-col gap-3">
          <Skeleton height={44} radius="md" />
          <Skeleton height={72} radius="md" />
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} height={36} radius="sm" />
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
            <div className="flex flex-col gap-4 border-t border-gray-200 pt-5">
              <ReceiptEncumbrancePanel
                detail={encumbranceQuery.data}
                loading={encumbranceQuery.isLoading}
              />

              {pledgeElsewhere && (
                <p className="text-sm text-gray-500">
                  Only an active receipt can be pledged. To pledge from this
                  lot, open its active receipt.
                </p>
              )}
            </div>
          )}
        </>
      ) : (
        <EmptyState
          compact
          title="Receipt not found"
          description="We couldn't find this receipt."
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
          maxQuantity={pledgeMax}
        />
      )}
    </DrawerShell>
  );
};

/** Shows a receipt's details in the shared drawer while `receiptId` is
 *  set; closing it calls `onClose`. */
export const ReceiptDetailDrawer = ({
  receiptId,
  onClose,
}: ReceiptDetailModalProps) => {
  useDetailDrawer(
    receiptId,
    () => ({
      title: "Receipt details",
      size: "lg",
      // A fresh panel per receipt, so its drill-down starts at the top.
      component: (
        <ReceiptDetailPanel key={receiptId} receiptId={receiptId as string} />
      ),
    }),
    onClose,
  );
  return null;
};
