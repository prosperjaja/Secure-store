"use client";

import { useMemo, useState } from "react";
import { Skeleton } from "@mantine/core";
import clsx from "clsx";
import { Edit2, ReceiptItem } from "iconsax-reactjs";

import { useWmReceiptDetail } from "../../hooks/wm/use-wm-receipt-detail";
import { useEditWmDeposit } from "../../hooks/wm/use-edit-wm-deposit";
import { useWmWarehouses } from "../../hooks/wm/use-wm-warehouses";
import { warehouseCommodities } from "../../api/types/wm";
import {
  WmLedgerEntry,
  WmReceiptDetail,
  WmReceiptNode,
} from "../../api/types/wm";
import { EmptyState } from "../shared/empty-state";
import { DrawerShell } from "../shared/collateral-ui";
import { useDrawerContext } from "../providers/drawer-provider";
import { useDetailDrawer } from "../../hooks/use-detail-drawer";
import { EditDepositModal } from "../shared/edit-deposit-modal";
import { closeIfStale } from "../../lib/conflicts";
import { evaluateDepositEdit } from "../../lib/edit-permissions";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { brand, gray } from "../ui/tokens";
import { formatDateTime, formatQty, formatQtyUnit } from "../../lib/format";
import { getRoleDisplayName } from "../../types/auth";

interface Props {
  receiptId: string | null;
  onClose: () => void;
  /** A tenant admin looking in: no edits (they correct receipts from
   *  receipt management). */
  readOnly?: boolean;
}

const prettyStatus = (raw?: string | null) =>
  (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());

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

const receiptNo = (n?: WmReceiptNode | null) =>
  n?.receiptNumber ?? n?.receiptCode ?? n?.id ?? "—";

const qtyText = (n?: WmReceiptNode | null) =>
  !n || n.quantity == null ? "—" : formatQtyUnit(n.quantity, n.unit);

const warehouseText = (w?: WmReceiptNode["warehouse"]): string | null => {
  if (!w) return null;
  if (typeof w === "string") return w;
  return [w.name, w.location].filter(Boolean).join(" · ") || null;
};

const ownerName = (n?: WmReceiptNode | null): string | null => {
  if (n?.owner) {
    const full = [n.owner.firstName, n.owner.lastName]
      .filter(Boolean)
      .join(" ");
    if (full) return full;
  }
  return n?.clientName ?? n?.clientCode ?? null;
};

const NodeRow = ({
  node,
  highlight,
}: {
  node: WmReceiptNode;
  highlight?: boolean;
}) => (
  <div
    className={clsx(
      "flex items-center justify-between gap-3 rounded-lg border px-3 py-2",
      highlight
        ? "border-brand-200 bg-brand-25"
        : "border-gray-200 bg-white"
    )}
  >
    <div className="flex min-w-0 flex-col">
      <span className="text-sm font-medium text-gray-900 tabular-nums">
        {receiptNo(node)}
      </span>
      <span className="text-xs text-gray-500">
        {[node.commodity ?? node.commodityName, qtyText(node)]
          .filter((v) => v && v !== "—")
          .join(" · ") || "—"}
      </span>
    </div>
    <StatusPill status={node.status ?? node.group} />
  </div>
);

/** Resolve the focused receipt + lineage/ledger across tolerant key names. */
const resolve = (d: WmReceiptDetail) => {
  const node = d.node ?? d.receipt ?? d;
  const prov = d.provenance;
  const pathToRoot: WmReceiptNode[] = Array.isArray(prov)
    ? prov
    : Array.isArray(prov?.pathToRoot)
    ? prov.pathToRoot
    : d.pathToRoot ?? d.ancestors ?? [];
  const descendants = d.descendants ?? d.children ?? [];
  const ledger = d.timeline ?? d.ledger ?? d.ledgerTimeline ?? [];
  return { node, pathToRoot, descendants, ledger };
};

const Body = ({
  detail,
  readOnly,
}: {
  detail: WmReceiptDetail;
  readOnly?: boolean;
}) => {
  const { node, pathToRoot, descendants, ledger } = resolve(detail);
  const origin = detail.origin;
  const originText =
    origin?.sourceTxnType ?? origin?.sourceEvent?.eventType ?? null;

  const [editOpen, setEditOpen] = useState(false);
  const editDeposit = useEditWmDeposit();
  // The manager's warehouses and what they accept: the edit form's pickers.
  const warehouses = useWmWarehouses();
  const warehouseOptions = useMemo(
    () =>
      (warehouses.data ?? []).map((w) => ({ value: w.id, label: w.name })),
    [warehouses.data]
  );
  const commodityOptions = useMemo(() => {
    const byId = new Map<string, string>();
    for (const w of warehouses.data ?? []) {
      for (const c of warehouseCommodities(w)) {
        const label = c.name ?? c.commodity;
        if (c.id && label && !byId.has(c.id)) byId.set(c.id, label);
      }
    }
    return [...byId].map(([value, label]) => ({ value, label }));
  }, [warehouses.data]);
  const editDecision = evaluateDepositEdit({
    status: node?.status ?? null,
    role: "WM",
  });

  return (
    <div className="flex flex-col gap-4">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50">
            <ReceiptItem size={18} color={brand[700]} />
          </span>
          <div className="flex flex-col">
            <span className="text-xs text-gray-500">Receipt</span>
            <span className="text-base font-semibold tracking-tight text-gray-900 tabular-nums">
              {receiptNo(node)}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill status={node?.status ?? node?.group} />
          {editDecision.canEdit && !readOnly && (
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

      <EditDepositModal
        opened={editOpen}
        onClose={() => setEditOpen(false)}
        receipt={{
          id: node?.id,
          receiptNumber: receiptNo(node),
          status: node?.status ?? null,
          quantity: node?.quantity ?? null,
          unit: node?.unit ?? null,
          grade: node?.grade ?? null,
          commodity: node?.commodity ?? node?.commodityName ?? null,
          commodityId: node?.commodityId ?? null,
          warehouse: node?.warehouse ?? null,
          warehouseId: node?.warehouseId ?? null,
        }}
        role="WM"
        commodityOptions={commodityOptions}
        warehouseOptions={warehouseOptions}
        isSubmitting={editDeposit.isPending}
        error={editDeposit.error}
        onSubmit={(payload) => {
          if (!node?.id) return;
          editDeposit.mutate(
            { receiptId: node.id, payload },
            {
              onSuccess: () => setEditOpen(false),
              onError: closeIfStale(() => setEditOpen(false)),
            }
          );
        }}
      />

      {/* Details grid */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 p-4 sm:grid-cols-2">
        <Field
          label="Commodity"
          value={node?.commodity ?? node?.commodityName ?? "—"}
        />
        <Field label="Quantity" value={qtyText(node)} />
        {node?.grade != null && (
          <Field label="Grade" value={String(node.grade)} />
        )}
        {warehouseText(node?.warehouse) && (
          <Field
            label="Warehouse"
            value={warehouseText(node?.warehouse)}
          />
        )}
        {ownerName(node) && (
          <Field label="Client" value={ownerName(node)} />
        )}
        {node?.group && (
          <Field label="Group" value={prettyStatus(node.group)} />
        )}
        {node?.approvalStatus && (
          <Field
            label="Approval"
            value={prettyStatus(node.approvalStatus)}
          />
        )}
        {originText && (
          <Field label="Origin" value={prettyStatus(originText)} />
        )}
        {node?.createdAt && (
          <Field label="Created" value={fmtDate(node.createdAt)} />
        )}
      </div>

      {/* Provenance — path to root */}
      {pathToRoot.length > 0 && (
        <section className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold text-gray-900">
            Provenance (path to root)
          </h4>
          <div className="flex flex-col gap-2">
            {pathToRoot.map((p, i) => (
              <NodeRow
                key={p.id ?? i}
                node={p}
                highlight={(p.id ?? "") === (node?.id ?? "__")}
              />
            ))}
          </div>
        </section>
      )}

      {/* Descendants */}
      {descendants.length > 0 && (
        <section className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold text-gray-900">
            Descendants
          </h4>
          <div className="flex flex-col gap-2">
            {descendants.map((c, i) => (
              <NodeRow key={c.id ?? i} node={c} />
            ))}
          </div>
        </section>
      )}

      {/* Ledger timeline */}
      {ledger.length > 0 && (
        <section className="flex flex-col gap-2">
          <h4 className="text-sm font-semibold text-gray-900">
            Ledger timeline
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
const ReceiptDetailPanel = ({
  receiptId,
  readOnly,
}: {
  receiptId: string;
  readOnly?: boolean;
}) => {
  const { closeDrawer } = useDrawerContext();
  const { data, isLoading, isError } = useWmReceiptDetail(receiptId);

  return (
    <DrawerShell
      eyebrow="Warehouse receipt"
      title="Receipt details"
      subtitle="Its quantity, grade and history, from deposit to today."
      icon={null}
      onClose={closeDrawer}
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
          title="Couldn't load this receipt"
          description="The receipt details failed to load."
        />
      ) : data ? (
        <Body detail={data} readOnly={readOnly} />
      ) : (
        <EmptyState
          compact
          title="Receipt not found"
          description="We couldn't locate this receipt."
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
  readOnly,
}: Props) => {
  useDetailDrawer(
    receiptId,
    () => ({
      title: "Receipt details",
      size: "lg",
      component: (
        <ReceiptDetailPanel
          receiptId={receiptId as string}
          readOnly={readOnly}
        />
      ),
    }),
    onClose,
  );
  return null;
};
