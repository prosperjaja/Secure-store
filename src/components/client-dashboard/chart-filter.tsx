"use client";

import clsx from "clsx";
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
    <div className="rounded-lg p-1.5 bg-slate-100 flex items-center gap-1.5 w-fit">
      {filterOptions.map((option) => (
        <button
          key={option.value}
          type="button"
          className={clsx(
            "!text-sm font-medium text-[#0E1C43] rounded-lg px-2 py-0.5 cursor-pointer",
            value === option.value && "text-white bg-blue-500"
          )}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
};
