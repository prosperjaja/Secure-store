"use client";

import { Archive, Box, Graph, TrendUp } from "iconsax-reactjs";

import { WmTransactionStats } from "@/src/api/types/wm";
import { StatCard, StatGrid } from "@/src/components/ui/stat-card";
import { brand } from "@/src/components/ui/tokens";
import { formatQty } from "@/src/lib/format";

export const TransactionOverviewCards = ({
  stats,
  loading,
}: {
  stats?: WmTransactionStats;
  loading?: boolean;
}) => (
  <StatGrid columns={4}>
    <StatCard
      label="Transactions"
      icon={<Graph size={16} color={brand[700]} />}
      value={formatQty(stats?.totalTransaction ?? stats?.total ?? 0)}
      caption="all recorded movements"
      loading={loading}
    />
    <StatCard
      label="Deposits"
      icon={<Box size={16} color={brand[700]} />}
      value={formatQty(stats?.totalDeposit ?? stats?.deposit ?? 0)}
      caption="commodity received"
      loading={loading}
    />
    <StatCard
      label="Pledges"
      icon={<Archive size={16} color={brand[700]} />}
      value={formatQty(stats?.totalPledges ?? stats?.pledges ?? 0)}
      caption="receipts pledged to financiers"
      loading={loading}
    />
    <StatCard
      label="Dispatches"
      icon={<TrendUp size={16} color={brand[700]} />}
      value={formatQty(stats?.totalDispatches ?? stats?.dispatches ?? 0)}
      caption="withdrawals released"
      loading={loading}
    />
  </StatGrid>
);
