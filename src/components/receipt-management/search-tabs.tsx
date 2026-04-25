"use client";

import clsx from "clsx";

export type ReceiptTab = "all" | "active" | "pledged" | "withdrawn";

const TABS: { value: ReceiptTab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "pledged", label: "Pledged" },
  { value: "withdrawn", label: "Withdrawn" },
];

interface SearchTabsProps {
  value: ReceiptTab;
  onChange: (value: ReceiptTab) => void;
}

export const SearchTabs = ({ value, onChange }: SearchTabsProps) => {
  return (
    <div className="flex items-center justify-between gap-4 w-full">
      <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange(tab.value)}
            className={clsx(
              "px-6 py-1.5 text-sm font-medium rounded-lg transition-colors cursor-pointer",
              value === tab.value
                ? "bg-white text-[#344054] shadow-sm border border-[#D0D5DD]"
                : "bg-transparent text-[#667085]"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
};
