"use client";

import { People, ShieldCross, UserTick } from "iconsax-reactjs";

import { ManagerListStats } from "../../api/types/managers";
import { formatQty } from "../../lib/format";
import { StatCard, StatGrid } from "../ui/stat-card";
import { brand } from "../ui/tokens";

type Props = {
  stats?: ManagerListStats;
  isLoading: boolean;
};

const value = (n?: number) => (typeof n === "number" ? formatQty(n) : "—");

export const ManagersOverviewCards = ({ stats, isLoading }: Props) => {
  const inactiveTotal =
    typeof stats?.inactive === "number" ||
    typeof stats?.suspended === "number" ||
    typeof stats?.deactivated === "number"
      ? (stats?.inactive ?? 0) +
        (stats?.suspended ?? 0) +
        (stats?.deactivated ?? 0)
      : undefined;
  const added = stats?.newlyRegistered;

  return (
    <StatGrid columns={3}>
      <StatCard
        label="Total managers"
        icon={<People size={16} color={brand[700]} />}
        value={value(stats?.total)}
        delta={typeof added === "number" ? `+${formatQty(added)}` : undefined}
        trend={added ? "up" : "flat"}
        caption={typeof added === "number" ? "added recently" : "across your tenant"}
        loading={isLoading}
      />
      <StatCard
        label="Active"
        icon={<UserTick size={16} color={brand[700]} />}
        value={value(stats?.active)}
        caption="can sign in and work"
        loading={isLoading}
      />
      <StatCard
        label="Inactive or suspended"
        icon={<ShieldCross size={16} color={brand[700]} />}
        value={value(inactiveTotal)}
        caption="includes deactivated accounts"
        loading={isLoading}
      />
    </StatGrid>
  );
};
