"use client";

import { Box1, People, Receipt1, Wallet } from "iconsax-reactjs";

import { AdminWarehouseSummary } from "../../api/types/admin-warehouses";
import { formatQty } from "../../lib/format";
import { StatCard, StatGrid } from "../ui/stat-card";
import { brand } from "../ui/tokens";

type Props = {
  summary?: AdminWarehouseSummary;
  isLoading: boolean;
};

const num = (n?: number) => (typeof n === "number" ? formatQty(n) : "—");

const formatMoney = (n?: number, currency?: string) => {
  if (typeof n !== "number") return "—";
  const symbol =
    currency === "USD"
      ? "$"
      : currency === "EUR"
      ? "€"
      : currency === "GBP"
      ? "£"
      : "₦";
  return `${symbol}${n.toLocaleString()}`;
};

export const WarehousePortfolioCards = ({ summary, isLoading }: Props) => {
  const hasMt = typeof summary?.totalCommodityMt === "number";
  const icon = (I: typeof People) => <I size={16} color={brand[700]} />;
  return (
    <StatGrid columns={4}>
      <StatCard
        label="Clients"
        icon={icon(People)}
        value={num(summary?.totalClients)}
        caption="depositors with active receipts"
        loading={isLoading}
      />
      <StatCard
        label="Stored commodity"
        icon={icon(Box1)}
        value={num(hasMt ? summary?.totalCommodityMt : summary?.totalCommodity)}
        unit={hasMt ? "MT" : undefined}
        caption="currently at this warehouse"
        loading={isLoading}
      />
      <StatCard
        label="Receipts"
        icon={icon(Receipt1)}
        value={num(summary?.totalReceipts)}
        caption="warehouse receipts issued"
        loading={isLoading}
      />
      <StatCard
        label="Storage fees"
        icon={icon(Wallet)}
        value={formatMoney(summary?.totalStorageFee, summary?.currency)}
        caption="billed across active receipts"
        loading={isLoading}
      />
    </StatGrid>
  );
};
