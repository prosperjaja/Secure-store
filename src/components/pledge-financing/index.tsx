"use client";

import { useState } from "react";
import { Add, Wallet } from "iconsax-reactjs";

import { Pledge, PledgeStatus } from "@/src/api/types/collateral";
import { useMyPledges } from "@/src/hooks/collateral/use-my-pledges";
import { useDrawerContext } from "../providers/drawer-provider";
import { formatUnit } from "../request-withdrawal/fee-utils";
import {
  ActionButton,
  ListState,
  PILL,
  PageHeader,
  PillStyle,
  PillTabs,
  StatusPill,
  TableShell,
  cellClass,
  cellMuted,
  rowClass,
} from "../shared/collateral-ui";
import { NewPledgeForm } from "./new-pledge-form";
import { PledgeDetailModal } from "./pledge-detail-modal";

const STATUS_PILLS: Record<PledgeStatus, PillStyle> = {
  PENDING: PILL.amber("Awaiting Financier"),
  ACCEPTED: PILL.green("Accepted — Liened"),
  REJECTED: PILL.red("Rejected"),
  EXPIRED: PILL.gray("Expired"),
  CANCELLED: PILL.gray("Cancelled"),
};

const STATUS_TABS: { key: PledgeStatus | "ALL"; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "ACCEPTED", label: "Accepted" },
  { key: "REJECTED", label: "Rejected" },
];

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

/**
 * Client "Financing" hub — replaces the legacy Take-a-Loan wizard. Pledge
 * receipts to financiers serving your warehouses and track every pledge's
 * status. The loan itself is agreed off-platform; this manages the
 * collateral side.
 */
export const PledgeFinancing = () => {
  const { openDrawer, closeDrawer } = useDrawerContext();
  const [status, setStatus] = useState<PledgeStatus | "ALL">("ALL");
  const [detailFor, setDetailFor] = useState<Pledge | null>(null);

  const pledgesQuery = useMyPledges(
    status === "ALL" ? undefined : { status },
  );

  const pledges = pledgesQuery.data?.items ?? [];

  const openNewPledge = () =>
    openDrawer({
      component: <NewPledgeForm onClose={closeDrawer} />,
      size: "45%",
    });

  return (
    <div className="flex flex-col h-full p-6 gap-6 overflow-auto bg-[#F9FAFB]">
      <PageHeader
        eyebrow="Collateral financing"
        title="Financing"
        subtitle="Pledge your warehouse receipts to a financier as loan collateral, and track every pledge from submission to lien."
        icon={<Wallet size={20} color="#fff" variant="Bold" />}
        actions={
          <ActionButton
            variant="primary"
            onClick={openNewPledge}
            className="!bg-white !bg-none !text-[#3850d9] !shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)] hover:!bg-white/95"
          >
            <Add size={16} color="#3850d9" />
            New Pledge
          </ActionButton>
        }
      />

      <PillTabs
        layoutId="my-pledges-status"
        tabs={STATUS_TABS}
        active={status}
        onChange={setStatus}
      />

      <ListState
        loading={pledgesQuery.isLoading}
        error={pledgesQuery.isError}
        empty={pledges.length === 0}
        emptyTitle="No pledges yet"
        emptyMessage="Pledge a receipt to a financier to unlock financing against your stored commodities."
        emptyIcon={<Wallet size={22} color="#4A3AFF" variant="Bold" />}
        emptyAction={
          <ActionButton variant="primary" size="sm" onClick={openNewPledge}>
            <Add size={14} color="#fff" />
            New Pledge
          </ActionButton>
        }
        onRetry={() => pledgesQuery.refetch()}
      />

      {!pledgesQuery.isLoading && !pledgesQuery.isError && pledges.length > 0 ? (
        <TableShell
          minWidth={960}
          headers={[
            "Financier",
            "Receipt",
            "Commodity",
            "Quantity",
            "Valuation",
            "Submitted",
            "Expires",
            "Status",
            "",
          ]}
        >
          {pledges.map((pledge: Pledge) => (
            <tr
              key={pledge.id}
              className={`${rowClass} cursor-pointer`}
              onClick={() => setDetailFor(pledge)}
            >
              <td className={`${cellClass} font-semibold`}>
                {pledge.financier.name}
              </td>
              <td className={`${cellClass} font-mono text-xs tracking-wide`}>
                {pledge.receipt.receiptNumber}
              </td>
              <td className={cellClass}>
                {pledge.receipt.commodity}
                {pledge.receipt.grade ? (
                  <span className="text-[#667085]">
                    {" "}
                    · {pledge.receipt.grade}
                  </span>
                ) : null}
              </td>
              <td className={`${cellClass} tabular-nums`}>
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
                  <ActionButton
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDetailFor(pledge);
                    }}
                  >
                    View
                  </ActionButton>
                </div>
              </td>
            </tr>
          ))}
        </TableShell>
      ) : null}

      <PledgeDetailModal
        pledge={detailFor}
        onClose={() => setDetailFor(null)}
      />
    </div>
  );
};
