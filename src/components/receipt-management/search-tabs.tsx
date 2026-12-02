"use client";

import { PillTabs } from "../shared/collateral-ui";
import { useReceiptStats } from "../../hooks/receipts/use-receipt-stats";

export type ReceiptTab = "all" | "active" | "liened" | "cancelled";

const TABS: { value: ReceiptTab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "liened", label: "On hold" },
  { value: "cancelled", label: "Closed" },
];

interface SearchTabsProps {
  value: ReceiptTab;
  onChange: (value: ReceiptTab) => void;
}

/** Segmented status groups with counts from GET /receipts/stats. */
export const SearchTabs = ({ value, onChange }: SearchTabsProps) => {
  const { data } = useReceiptStats();

  // Canonical bucket counts live under `byGroup` (active + liened +
  // cancelled === total). Legacy aliases stay as a fallback.
  const counts: Record<ReceiptTab, number | undefined> = {
    all: data?.total ?? data?.totalIssued,
    active: data?.byGroup?.active ?? data?.totalActive,
    liened: data?.byGroup?.liened ?? data?.totalPledged,
    cancelled: data?.byGroup?.cancelled,
  };

  return (
    <PillTabs
      layoutId="receipt-tabs"
      active={value}
      onChange={onChange}
      tabs={TABS.map((t) => ({
        key: t.value,
        label: t.label,
        count: counts[t.value],
      }))}
    />
  );
};
