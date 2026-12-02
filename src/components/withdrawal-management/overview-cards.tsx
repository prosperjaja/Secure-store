"use client";

import { Clock, CloseCircle, DocumentText, TickCircle } from "iconsax-reactjs";

import { WmWithdrawalStats } from "@/src/api/types/wm";
import { StatCard, StatGrid } from "@/src/components/ui/stat-card";
import { brand } from "@/src/components/ui/tokens";
import { formatQty } from "@/src/lib/format";

interface Props {
  stats?: WmWithdrawalStats;
  loading?: boolean;
}

export const WithdrawalOverviewCards = ({ stats, loading }: Props) => (
  <StatGrid columns={4}>
    <StatCard
      label="All requests"
      icon={<DocumentText size={16} color={brand[700]} />}
      value={formatQty(stats?.all ?? stats?.total ?? 0)}
      caption="every request you've received"
      loading={loading}
    />
    <StatCard
      label="Approved"
      icon={<TickCircle size={16} color={brand[700]} />}
      value={formatQty(stats?.approved ?? 0)}
      caption="cleared by the tenant admin"
      loading={loading}
    />
    <StatCard
      label="Pending"
      icon={<Clock size={16} color={brand[700]} />}
      value={formatQty(stats?.pending ?? 0)}
      caption="awaiting approval or payment"
      loading={loading}
    />
    <StatCard
      label="Rejected"
      icon={<CloseCircle size={16} color={brand[700]} />}
      value={formatQty(stats?.rejected ?? 0)}
      caption="declined or cancelled"
      loading={loading}
    />
  </StatGrid>
);
