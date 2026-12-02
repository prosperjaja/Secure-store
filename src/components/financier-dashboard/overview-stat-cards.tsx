"use client";

import { Box1, Buildings2, Link1, Money } from "iconsax-reactjs";

import { FinancierDashboardSummary } from "../../api/types/collateral";
import { StatCard, StatGrid } from "../ui/stat-card";
import { brand } from "../ui/tokens";
import { formatNaira } from "./money";

type OverviewStatCardsProps = {
  summary?: FinancierDashboardSummary;
  loading?: boolean;
};

const plural = (n: number, word: string) =>
  `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;

export const OverviewStatCards = ({
  summary,
  loading,
}: OverviewStatCardsProps) => {
  const exposure = summary?.exposure;
  const pending = summary?.pending;

  return (
    <StatGrid columns={4}>
      <StatCard
        label="Collateral under lien"
        icon={<Money size={16} color={brand[700]} />}
        value={formatNaira(exposure?.totalLienedValue)}
        caption="valued at today's prices"
        loading={loading}
      />
      <StatCard
        label="Active liens"
        icon={<Box1 size={16} color={brand[700]} />}
        value={exposure ? exposure.lienCount.toLocaleString() : "—"}
        caption={exposure ? `held for ${plural(exposure.clientCount, "client")}` : undefined}
        loading={loading}
      />
      <StatCard
        label="Onboarded warehouses"
        icon={<Buildings2 size={16} color={brand[700]} />}
        value={exposure ? exposure.warehouseCount.toLocaleString() : "—"}
        caption="where clients can pledge to you"
        loading={loading}
      />
      <StatCard
        label="Pending decisions"
        icon={<Link1 size={16} color={brand[700]} />}
        value={
          pending
            ? (pending.pledges + pending.releaseRequests).toLocaleString()
            : "—"
        }
        caption={
          pending
            ? `${plural(pending.pledges, "pledge")} · ${plural(pending.releaseRequests, "release")}`
            : undefined
        }
        loading={loading}
      />
    </StatGrid>
  );
};
