"use client";

import clsx from "clsx";
import { motion } from "framer-motion";
import { ActivityTrendRange } from "../../api/types/dashboard";

const filterOptions: { label: string; value: ActivityTrendRange }[] = [
  { label: "1Y", value: "1Y" },
  { label: "6M", value: "6M" },
  { label: "3M", value: "3M" },
  { label: "1M", value: "1M" },
];

interface ChartFilterProps {
  value: ActivityTrendRange;
  onChange: (value: ActivityTrendRange) => void;
}

export const ChartFilter = ({ value, onChange }: ChartFilterProps) => {
  return (
    <div className="rounded-xl p-1 bg-slate-100/80 border border-slate-200/60 flex items-center gap-0.5 w-fit">
      {filterOptions.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={clsx(
              "relative !text-xs font-semibold rounded-lg px-2.5 py-1 cursor-pointer transition-colors duration-200",
              active ? "text-white" : "text-[#475467] hover:text-[#0E1C43]"
            )}
          >
            {active && (
              <motion.span
                layoutId="chart-filter-active-pill"
                className="absolute inset-0 rounded-lg bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            )}
            <span className="relative z-10">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
};
