"use client";

import clsx from "clsx";
import { motion } from "framer-motion";

type TransactionType =
  | "all"
  | "withdrawal"
  | "deposit"
  | "pledged"
  | "trade";

interface TransactionTabsProps {
  activeTab: TransactionType;
  onTabChange: (tab: TransactionType) => void;
}

const TABS: { value: TransactionType; label: string }[] = [
  { value: "all", label: "All" },
  { value: "deposit", label: "Deposit" },
  { value: "withdrawal", label: "Withdrawal" },
  { value: "pledged", label: "Pledged" },
  { value: "trade", label: "Trade" },
];

export const TransactionTabs = ({
  activeTab,
  onTabChange,
}: TransactionTabsProps) => {
  return (
    <div className="flex items-center gap-1 bg-white/70 backdrop-blur border border-gray-200/70 rounded-xl p-1 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      {TABS.map((tab) => {
        const active = activeTab === tab.value;
        return (
          <button
            key={tab.value}
            onClick={() => onTabChange(tab.value)}
            className={clsx(
              "relative px-4 py-1.5 text-sm font-semibold rounded-lg transition-colors duration-200 cursor-pointer",
              active ? "text-white" : "text-[#667085] hover:text-[#344054]"
            )}
          >
            {active && (
              <motion.span
                layoutId="txn-tabs-active-pill"
                className="absolute inset-0 rounded-lg bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export type { TransactionType };
