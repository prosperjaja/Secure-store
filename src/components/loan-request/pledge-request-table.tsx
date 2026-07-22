"use client";

import { ReceiptItem } from "iconsax-reactjs";

import { Pledge, PledgeStatus } from "@/src/api/types/collateral";
import { formatUnit } from "../request-withdrawal/fee-utils";
import {
  ActionButton,
  PILL,
  PillStyle,
  StatusPill,
  TableShell,
  cellClass,
  cellMuted,
  rowClass,
} from "../shared/collateral-ui";

const STATUS_PILLS: Record<PledgeStatus, PillStyle> = {
  PENDING: PILL.amber("Pending"),
  ACCEPTED: PILL.green("Accepted"),
  REJECTED: PILL.red("Rejected"),
  EXPIRED: PILL.gray("Expired"),
  CANCELLED: PILL.gray("Cancelled"),
};

const formatDate = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

const formatNaira = (value?: string | null) => {
  const n = Number(value);
  if (!value || Number.isNaN(n)) return "—";
  return `₦${n.toLocaleString()}`;
};

type PledgeRequestTableProps = {
  pledges: Pledge[];
  onReview: (pledge: Pledge) => void;
};

export const PledgeRequestTable = ({
  pledges,
  onReview,
}: PledgeRequestTableProps) => {
  return (
    <TableShell
      minWidth={1020}
      headers={[
        "Receipt",
        "Client",
        "Warehouse",
        "Commodity",
        "Quantity",
        "Valuation",
        "Requested",
        "Expires",
        "Status",
        "",
      ]}
    >
      {pledges.map((pledge) => (
        <tr
          key={pledge.id}
          className={`${rowClass} cursor-pointer`}
          onClick={() => onReview(pledge)}
        >
          <td className={cellClass}>
            <span className="inline-flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#F4F3FF] flex-shrink-0">
                <ReceiptItem size={14} color="#5925DC" variant="Bold" />
              </span>
              <span className="font-mono font-semibold text-xs tracking-wide">
                {pledge.receipt.receiptNumber}
              </span>
            </span>
          </td>
          <td className={`${cellClass} font-medium`}>{pledge.client.name}</td>
          <td className={cellMuted}>{pledge.warehouse.name}</td>
          <td className={cellClass}>
            {pledge.receipt.commodity}
            {pledge.receipt.grade ? (
              <span className="text-[#667085]"> · {pledge.receipt.grade}</span>
            ) : null}
          </td>
          <td className={`${cellClass} tabular-nums font-medium`}>
            {pledge.quantity} {formatUnit(pledge.receipt.unit)}
          </td>
          <td className={`${cellClass} tabular-nums font-semibold`}>
            {formatNaira(pledge.valuationAtPledge)}
          </td>
          <td className={cellMuted}>{formatDate(pledge.createdAt)}</td>
          <td className={cellMuted}>{formatDate(pledge.expiresAt)}</td>
          <td className="py-3.5 px-4">
            <StatusPill
              style={STATUS_PILLS[pledge.status] ?? STATUS_PILLS.PENDING}
            />
          </td>
          <td className="py-3.5 px-4">
            <div className="flex items-center justify-end">
              {pledge.status === "PENDING" ? (
                <ActionButton
                  variant="primary"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onReview(pledge);
                  }}
                >
                  Review
                </ActionButton>
              ) : (
                <ActionButton
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onReview(pledge);
                  }}
                >
                  View
                </ActionButton>
              )}
            </div>
          </td>
        </tr>
      ))}
    </TableShell>
  );
};
