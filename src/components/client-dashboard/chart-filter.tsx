"use client";

import clsx from "clsx";
import { MeActivityTrendRange } from "../../api/types/me";

/** Small segmented control for chart ranges and periods. */
export function Segmented<V extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { label: string; value: V }[];
  value: V;
  onChange: (value: V) => void;
  /** Accessible name for the group. */
  label: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex w-fit items-center gap-0.5 rounded-lg bg-gray-100 p-0.5"
    >
      {options.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={clsx(
              "rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30",
              active
                ? "bg-white text-gray-900 shadow-xs"
                : "text-gray-500 hover:text-gray-700"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

const filterOptions: { label: string; value: MeActivityTrendRange }[] = [
  { label: "7D", value: "7d" },
  { label: "1M", value: "1m" },
  { label: "3M", value: "3m" },
  { label: "1Y", value: "1y" },
];

interface ChartFilterProps {
  value: MeActivityTrendRange;
  onChange: (value: MeActivityTrendRange) => void;
}

export const ChartFilter = ({ value, onChange }: ChartFilterProps) => (
  <Segmented
    label="Time range"
    options={filterOptions}
    value={value}
    onChange={onChange}
  />
);
