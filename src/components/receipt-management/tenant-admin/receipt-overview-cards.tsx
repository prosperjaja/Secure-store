"use client";

import {
  CloseCircle,
  DocumentText,
  Receipt1,
  TickCircle,
} from "iconsax-reactjs";

import {
  AdminReceiptListStats,
  AdminReceiptStatsResponse,
} from "../../../api/types/admin-receipts";
import { StatCard, StatGrid } from "../../ui/stat-card";
import { brand } from "../../ui/tokens";
import { formatQty } from "../../../lib/format";

type Props = {
  /**
   * Preferred — the dedicated `/admin/receipts/stats` payload. Each card
   * binds to a single field; SPLIT internal nodes are already excluded
   * server-side.
   */
  stats?: AdminReceiptStatsResponse;
  /**
   * Legacy fallback — the inline `stats` field on the list response, kept
   * so the cards still render numbers if the dedicated endpoint hasn't
   * been wired yet or is temporarily failing.
   */
  legacyStats?: AdminReceiptListStats;
  pendingCount?: number;
  isLoading: boolean;
};

const formatValue = (n?: number) =>
  typeof n === "number" ? formatQty(n) : "—";

export const ReceiptOverviewCards = ({
  stats,
  legacyStats,
  pendingCount,
  isLoading,
}: Props) => {
  // Prefer the dedicated stats endpoint; fall back to the legacy inline
  // numbers so the cards never blank out during an endpoint outage.
  const legacyPendingRejected =
    typeof legacyStats?.pending === "number" ||
    typeof legacyStats?.rejected === "number" ||
    typeof pendingCount === "number"
      ? (legacyStats?.pending ?? pendingCount ?? 0) +
        (legacyStats?.rejected ?? 0)
      : undefined;

  const pending = stats?.pendingReceipts;
  const rejected = stats?.rejectedReceipts;
  const splitCaption =
    typeof pending === "number" && typeof rejected === "number"
      ? `${formatQty(pending)} pending · ${formatQty(rejected)} rejected`
      : "awaiting a decision or rejected";

  return (
    <StatGrid columns={4}>
      <StatCard
        label="Total receipts"
        icon={<Receipt1 size={16} color={brand[700]} />}
        value={formatValue(stats?.totalReceipts ?? legacyStats?.total)}
        caption="across your tenant"
        loading={isLoading}
      />
      <StatCard
        label="Active receipts"
        icon={<DocumentText size={16} color={brand[700]} />}
        value={formatValue(stats?.activeReceipts ?? legacyStats?.active)}
        caption="held and available"
        loading={isLoading}
      />
      <StatCard
        label="Approved"
        icon={<TickCircle size={16} color={brand[700]} />}
        value={formatValue(stats?.approvedReceipts ?? legacyStats?.approved)}
        caption="by you or another admin"
        loading={isLoading}
      />
      <StatCard
        label="Pending or rejected"
        icon={<CloseCircle size={16} color={brand[700]} />}
        value={formatValue(stats?.pendingOrRejected ?? legacyPendingRejected)}
        caption={splitCaption}
        loading={isLoading}
      />
    </StatGrid>
  );
};
