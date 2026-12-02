"use client";

import { Box1, People, UserTick } from "iconsax-reactjs";

import { formatQty } from "../../lib/format";
import { StatCard, StatGrid } from "../ui/stat-card";
import { brand } from "../ui/tokens";

type Props = {
  totalClients?: number;
  activeClients?: number;
  assignedWarehouses?: number;
  isLoading?: boolean;
};

const value = (n?: number) => (typeof n === "number" ? formatQty(n) : "—");

export const ManagerPortfolioCards = ({
  totalClients,
  activeClients,
  assignedWarehouses,
  isLoading,
}: Props) => (
  <StatGrid columns={3}>
    <StatCard
      label="Clients"
      icon={<People size={16} color={brand[700]} />}
      value={value(totalClients)}
      caption="with receipts in this manager's warehouses"
      loading={isLoading}
    />
    <StatCard
      label="Active clients"
      icon={<UserTick size={16} color={brand[700]} />}
      value={value(activeClients)}
      caption="with at least one active receipt"
      loading={isLoading}
    />
    <StatCard
      label="Assigned warehouses"
      icon={<Box1 size={16} color={brand[700]} />}
      value={value(assignedWarehouses)}
      caption="that this manager oversees"
      loading={isLoading}
    />
  </StatGrid>
);
