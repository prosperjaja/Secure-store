"use client";

import { Profile2User, UserRemove, UserTick } from "iconsax-reactjs";

import { WmClientListStats } from "@/src/api/types/wm";
import { StatCard, StatGrid } from "@/src/components/ui/stat-card";
import { brand } from "@/src/components/ui/tokens";
import { formatQty } from "@/src/lib/format";

interface ClientsOverviewCardsProps {
  stats?: WmClientListStats;
  loading?: boolean;
}

export const ClientsOverviewCards = ({
  stats,
  loading,
}: ClientsOverviewCardsProps) => {
  const inactive = (stats?.inactive ?? 0) + (stats?.suspended ?? 0);
  const recent = stats?.newlyRegistered;

  return (
    <StatGrid columns={3}>
      <StatCard
        label="Clients"
        icon={<Profile2User size={16} color={brand[700]} />}
        value={formatQty(stats?.total ?? 0)}
        delta={typeof recent === "number" ? `+${formatQty(recent)}` : undefined}
        trend={recent ? "up" : "flat"}
        caption={
          typeof recent === "number"
            ? "registered recently"
            : "all registered clients"
        }
        loading={loading}
      />
      <StatCard
        label="Active"
        icon={<UserTick size={16} color={brand[700]} />}
        value={formatQty(stats?.active ?? 0)}
        caption="clients with an active profile"
        loading={loading}
      />
      <StatCard
        label="Inactive"
        icon={<UserRemove size={16} color={brand[700]} />}
        value={formatQty(inactive)}
        caption="inactive or suspended"
        loading={loading}
      />
    </StatGrid>
  );
};
