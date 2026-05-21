"use client";

import clsx from "clsx";
import { motion } from "framer-motion";
import { useReceiptStats } from "../../hooks/receipts/use-receipt-stats";

export type ReceiptTab = "all" | "active" | "liened" | "cancelled";

const TABS: { value: ReceiptTab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "liened", label: "Liened" },
  { value: "cancelled", label: "Cancelled" },
];

interface SearchTabsProps {
  value: ReceiptTab;
  onChange: (value: ReceiptTab) => void;
}

export const SearchTabs = ({ value, onChange }: SearchTabsProps) => {
  const { data } = useReceiptStats();

  // Backend now returns canonical bucket counts under `byGroup`:
  //   active + liened + cancelled === total
  // (SPLIT internal nodes excluded everywhere). Legacy aliases remain as a
  // fallback while the rollout finishes.
  const counts: Record<ReceiptTab, number | undefined> = {
    all: data?.total ?? data?.totalIssued,
    active: data?.byGroup?.active ?? data?.totalActive,
    liened: data?.byGroup?.liened ?? data?.totalPledged,
    cancelled: data?.byGroup?.cancelled,
  };

  return (
    <div className="flex items-center justify-between gap-4 w-full">
      <div className="flex items-center gap-1 bg-white/70 backdrop-blur border border-gray-200/70 rounded-xl p-1 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        {TABS.map((tab) => {
          const active = value === tab.value;
          const count = counts[tab.value];
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => onChange(tab.value)}
              className={clsx(
                "relative px-4 py-1.5 text-sm font-semibold rounded-lg transition-colors duration-200 cursor-pointer inline-flex items-center gap-2",
                active ? "text-white" : "text-[#667085] hover:text-[#344054]"
              )}
            >
              {active && (
                <motion.span
                  layoutId="receipt-tabs-active-pill"
                  className="absolute inset-0 rounded-lg bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_4px_14px_-4px_rgba(74,58,255,0.5)]"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <span className="relative z-10">{tab.label}</span>
              {typeof count === "number" && (
                <span
                  className={clsx(
                    "relative z-10 inline-flex items-center justify-center min-w-[22px] h-[18px] px-1.5 text-[10px] font-bold rounded-full tabular-nums transition-colors",
                    active
                      ? "bg-white/25 text-white border border-white/30"
                      : "bg-gray-100 text-[#475467] border border-gray-200/60"
                  )}
                >
                  {count.toLocaleString()}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
