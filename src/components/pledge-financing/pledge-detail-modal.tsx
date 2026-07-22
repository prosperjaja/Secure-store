"use client";

import { Modal } from "@mantine/core";
import { Wallet } from "iconsax-reactjs";

import { Pledge, PledgeStatus } from "@/src/api/types/collateral";
import { useCancelPledge } from "@/src/hooks/collateral/use-pledges";
import { formatUnit } from "../request-withdrawal/fee-utils";
import {
  ActionButton,
  PILL,
  PillStyle,
  StatusPill,
} from "../shared/collateral-ui";

const STATUS_PILLS: Record<PledgeStatus, PillStyle> = {
  PENDING: PILL.amber("Awaiting Financier"),
  ACCEPTED: PILL.green("Accepted — Liened"),
  REJECTED: PILL.red("Rejected"),
  EXPIRED: PILL.gray("Expired"),
  CANCELLED: PILL.gray("Cancelled"),
};

const STATUS_EXPLAINER: Record<PledgeStatus, string> = {
  PENDING:
    "Waiting for the financier's decision. You can cancel until they decide.",
  ACCEPTED:
    "The financier accepted — a lien is active on this volume until they release it.",
  REJECTED: "The financier declined this pledge. The volume is free again.",
  EXPIRED:
    "The financier didn't decide within the window — the volume was returned.",
  CANCELLED: "You cancelled this pledge before a decision was made.",
};

const fmtDateTime = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const formatNaira = (value?: string | null) => {
  const n = Number(value);
  if (!value || Number.isNaN(n)) return "—";
  return `₦${n.toLocaleString()}`;
};

type PledgeDetailModalProps = {
  pledge: Pledge | null;
  onClose: () => void;
};

/** Full breakdown of one pledge, with cancel while it's still pending. */
export const PledgeDetailModal = ({
  pledge,
  onClose,
}: PledgeDetailModalProps) => {
  const cancelPledge = useCancelPledge();

  if (!pledge) return null;

  const rows: { label: string; value: string; mono?: boolean }[] = [
    { label: "Financier", value: pledge.financier.name },
    { label: "Receipt", value: pledge.receipt.receiptNumber, mono: true },
    {
      label: "Commodity",
      value: `${pledge.receipt.commodity}${pledge.receipt.grade ? ` · ${pledge.receipt.grade}` : ""}`,
    },
    { label: "Warehouse", value: pledge.warehouse.name },
    {
      label: "Quantity",
      value: `${pledge.quantity} ${formatUnit(pledge.receipt.unit)}`,
    },
    {
      label: "Valuation at pledge",
      value: formatNaira(pledge.valuationAtPledge),
    },
    { label: "Submitted", value: fmtDateTime(pledge.createdAt) },
    ...(pledge.status === "PENDING"
      ? [{ label: "Expires", value: fmtDateTime(pledge.expiresAt) }]
      : [{ label: "Decided", value: fmtDateTime(pledge.decidedAt) }]),
  ];

  const isPending = pledge.status === "PENDING";

  return (
    <Modal
      opened
      onClose={cancelPledge.isPending ? () => undefined : onClose}
      centered
      radius="lg"
      size="md"
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      transitionProps={{ transition: "pop", duration: 220 }}
      title={
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#F4F3FF] border border-[#E0DDFF]">
            <Wallet size={17} color="#5925DC" variant="Bold" />
          </span>
          <div className="flex flex-col leading-tight">
            <span className="text-base font-semibold tracking-tight text-[#101828]">
              Pledge Details
            </span>
            <span className="text-xs font-mono text-[#667085]">
              {pledge.receipt.receiptNumber}
            </span>
          </div>
        </div>
      }
      classNames={{
        header: "!border-b !border-gray-100 !pb-3",
        body: "!pt-4",
        content: "!shadow-[0_24px_60px_-20px_rgba(16,24,40,0.25)]",
      }}
    >
      <div className="flex flex-col gap-4">
        {/* Status banner */}
        <div className="rounded-xl ring-1 ring-gray-100 bg-[radial-gradient(120%_120%_at_100%_0%,#FBFAFF_0%,#FFFFFF_60%)] p-3.5 flex items-start justify-between gap-3">
          <p className="text-xs text-[#667085] leading-relaxed flex-1">
            {STATUS_EXPLAINER[pledge.status]}
          </p>
          <StatusPill
            style={STATUS_PILLS[pledge.status] ?? STATUS_PILLS.PENDING}
          />
        </div>

        {/* Breakdown */}
        <div className="rounded-xl ring-1 ring-gray-100 bg-white divide-y divide-gray-100 overflow-hidden">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 px-4 py-2.5"
            >
              <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
                {row.label}
              </span>
              <span
                className={`text-sm font-semibold text-[#101828] text-right ${row.mono ? "font-mono tracking-wide" : ""}`}
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>

        {pledge.clientNote && (
          <div className="rounded-xl ring-1 ring-gray-100 bg-[#F9FAFB] px-4 py-3">
            <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider block mb-1">
              Your note
            </span>
            <p className="text-sm text-[#344054]">{pledge.clientNote}</p>
          </div>
        )}

        {pledge.decisionReason && (
          <div className="rounded-xl ring-1 ring-[#FECDCA]/70 bg-[radial-gradient(120%_120%_at_100%_0%,#FEE4E2_0%,#FFFFFF_60%)] px-4 py-3">
            <span className="text-[10px] font-bold text-[#B42318] uppercase tracking-wider block mb-1">
              Financier&apos;s reason
            </span>
            <p className="text-sm text-[#344054]">{pledge.decisionReason}</p>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-1">
          <ActionButton
            variant="subtle"
            onClick={onClose}
            disabled={cancelPledge.isPending}
          >
            Close
          </ActionButton>
          {isPending && (
            <ActionButton
              variant="dangerSolid"
              disabled={cancelPledge.isPending}
              onClick={() =>
                cancelPledge.mutate(pledge.id, { onSuccess: onClose })
              }
            >
              {cancelPledge.isPending ? "Cancelling…" : "Cancel Pledge"}
            </ActionButton>
          )}
        </div>
      </div>
    </Modal>
  );
};
