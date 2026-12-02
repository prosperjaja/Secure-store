"use client";

import { PillTabs } from "../shared/collateral-ui";

type TransactionType =
  | "all"
  | "withdrawal"
  | "deposit"
  | "pledged"
  | "release"
  | "trade";

interface TransactionTabsProps {
  activeTab: TransactionType;
  onTabChange: (tab: TransactionType) => void;
}

const TABS: { key: TransactionType; label: string }[] = [
  { key: "all", label: "All" },
  { key: "deposit", label: "Deposits" },
  { key: "withdrawal", label: "Withdrawals" },
  { key: "pledged", label: "Pledges" },
  { key: "release", label: "Releases" },
  { key: "trade", label: "Trades" },
];

export const TransactionTabs = ({
  activeTab,
  onTabChange,
}: TransactionTabsProps) => (
  <PillTabs
    layoutId="txn-type-tabs"
    tabs={TABS}
    active={activeTab}
    onChange={onTabChange}
  />
);

export type { TransactionType };
