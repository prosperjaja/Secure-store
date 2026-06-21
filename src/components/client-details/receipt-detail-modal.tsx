"use client";

import { useState } from "react";
import { Modal, Skeleton } from "@mantine/core";
import clsx from "clsx";
import { Edit2, ReceiptItem } from "iconsax-reactjs";

import { useWmReceiptDetail } from "../../hooks/wm/use-wm-receipt-detail";
import { useEditWmDeposit } from "../../hooks/wm/use-edit-wm-deposit";
import {
  WmLedgerEntry,
  WmReceiptDetail,
  WmReceiptNode,
} from "../../api/types/wm";
import { EmptyState } from "../shared/empty-state";
import { EditDepositModal } from "../shared/edit-deposit-modal";
import { evaluateDepositEdit } from "../../lib/edit-permissions";

interface Props {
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
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString();
};

const StatusPill = ({ status }: { status?: string | null }) => {
  const s =
    STATUS_STYLES[(status ?? "").toUpperCase()] ?? STATUS_STYLES.WITHDRAWN;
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

const receiptNo = (n?: WmReceiptNode | null) =>
  n?.receiptNumber ?? n?.receiptCode ?? n?.id ?? "—";

const qtyText = (n?: WmReceiptNode | null) => {
  if (!n || n.quantity == null) return "—";
  const q =
    typeof n.quantity === "number" ? n.quantity.toLocaleString() : n.quantity;
  return `${q}${n.unit ? ` ${n.unit}` : ""}`;
};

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
        ? "border-[#4F46E5]/30 bg-[#F4F3FF]"
        : "border-gray-100 bg-white"
    )}
  >
    <div className="flex flex-col">
      <span className="text-sm font-semibold text-[#101828]">
        {receiptNo(node)}
      </span>
      <span className="text-xs text-[#667085]">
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

const Body = ({ detail }: { detail: WmReceiptDetail }) => {
  const { node, pathToRoot, descendants, ledger } = resolve(detail);
  const origin = detail.origin;
  const originText =
    origin?.sourceTxnType ?? origin?.sourceEvent?.eventType ?? null;

  const [editOpen, setEditOpen] = useState(false);
  const editDeposit = useEditWmDeposit();
  const editDecision = evaluateDepositEdit({
    status: node?.status ?? null,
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
              <ReceiptItem size={20} color="#3850d9" variant="Bold" />
            </span>
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
                Receipt No.
              </span>
              <span className="text-base font-bold text-[#101828] tracking-tight">
                {receiptNo(node)}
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
            <StatusPill status={node?.status ?? node?.group} />
          </div>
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
          warehouse: node?.warehouse ?? null,
        }}
        role="WM"
        isSubmitting={editDeposit.isPending}
        onSubmit={(payload) => {
          if (!node?.id) return;
          editDeposit.mutate(
            { receiptId: node.id, payload },
            { onSuccess: () => setEditOpen(false) }
          );
        }}
      />

      {/* Details grid */}
      <div className="rounded-xl border border-gray-100 p-4 grid grid-cols-2 gap-x-4 gap-y-4">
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
          <h4 className="text-sm font-semibold text-[#101828]">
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
          <h4 className="text-sm font-semibold text-[#101828]">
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
          <h4 className="text-sm font-semibold text-[#101828]">
            Ledger timeline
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
    </div>
  );
};

export const ReceiptDetailModal = ({ receiptId, onClose }: Props) => {
  const { data, isLoading, isError } = useWmReceiptDetail(receiptId);

  return (
    <Modal
      opened={!!receiptId}
      onClose={onClose}
      centered
      size="lg"
      radius="lg"
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      transitionProps={{ transition: "pop", duration: 220 }}
      title={
        <span className="text-base font-semibold tracking-tight text-[#101828]">
          Receipt Details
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
          title="Couldn't load this receipt"
          description="The receipt details failed to load."
        />
      ) : data ? (
        <Body detail={data} />
      ) : (
        <EmptyState
          compact
          title="Receipt not found"
          description="We couldn't locate this receipt."
        />
      )}
    </Modal>
  );
};
