"use client";

import { Box1, Building, Chart } from "iconsax-reactjs";

import { AdminWarehouseStats } from "../../api/types/admin-warehouses";
import { formatQty } from "../../lib/format";
import { StatCard, StatGrid } from "../ui/stat-card";
import { brand } from "../ui/tokens";

type Props = {
  stats?: AdminWarehouseStats;
  isLoading: boolean;
};

const utilisationPct = (s?: AdminWarehouseStats): number | null => {
  if (
    typeof s?.totalUtilizationMt !== "number" ||
    typeof s?.totalCapacityMt !== "number" ||
    s.totalCapacityMt === 0
  ) {
    return null;
  }
  return Math.round((s.totalUtilizationMt / s.totalCapacityMt) * 100);
};

const num = (n?: number) => (typeof n === "number" ? formatQty(n) : "—");

export const WarehouseOverviewCards = ({ stats, isLoading }: Props) => {
  const utilisation = utilisationPct(stats);
  return (
    <StatGrid columns={3}>
      <StatCard
        label="Warehouses"
        icon={<Building size={16} color={brand[700]} />}
        value={num(stats?.totalWarehouses)}
        caption="across your tenant"
        loading={isLoading}
      />
      <StatCard
        label="Total capacity"
        icon={<Box1 size={16} color={brand[700]} />}
        value={num(stats?.totalCapacityMt)}
        unit={typeof stats?.totalCapacityMt === "number" ? "MT" : undefined}
        caption="combined storage capacity"
        loading={isLoading}
      />
      <StatCard
        label="In storage"
        icon={<Chart size={16} color={brand[700]} />}
        value={num(stats?.totalUtilizationMt)}
        unit={typeof stats?.totalUtilizationMt === "number" ? "MT" : undefined}
        caption={
          utilisation !== null
            ? `${utilisation}% of total capacity in use`
            : "currently stored"
        }
        loading={isLoading}
      />
    </StatGrid>
  );
};
