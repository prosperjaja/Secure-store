"use client";

import clsx from "clsx";
import { Menu } from "@mantine/core";
import { ArrowDown2, SearchNormal1, TickCircle } from "iconsax-reactjs";

import { brand, gray } from "./tokens";

export interface FilterOption {
  value: string;
  label: string;
}

/**
 * Dropdown filter chip. `""` is the "all" value; the chip tints once a
 * real value is picked so active filters are visible at a glance.
 */
export const FilterMenu = ({
  label,
  options,
  value,
  onChange,
}: {
  /** Shown when nothing is selected, e.g. "Status". */
  label: string;
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
}) => {
  const active = value !== "";
  const current = options.find((o) => o.value === value);

  return (
    <Menu
      position="bottom-start"
      width={220}
      shadow="md"
      transitionProps={{ transition: "pop-top-left", duration: 120 }}
    >
      <Menu.Target>
        <button
          type="button"
          className={clsx(
            "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors",
            active
              ? "border-brand-200 bg-brand-50 text-brand-800"
              : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
          )}
        >
          <span className="text-gray-500">{label}</span>
          {active && <span className="max-w-40 truncate">{current?.label}</span>}
          <ArrowDown2 size={14} color={active ? brand[700] : gray[500]} />
        </button>
      </Menu.Target>
      <Menu.Dropdown className="max-h-80 overflow-y-auto">
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Menu.Item
              key={`${o.value}-${o.label}`}
              onClick={() => onChange(o.value)}
              rightSection={
                selected ? (
                  <TickCircle size={16} color={brand[600]} variant="Bold" />
                ) : null
              }
              className={clsx(selected && "!bg-brand-50 !text-brand-800")}
            >
              {o.label}
            </Menu.Item>
          );
        })}
      </Menu.Dropdown>
    </Menu>
  );
};

export const SearchField = ({
  value,
  onChange,
  placeholder = "Search",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) => (
  <label className={clsx("relative block w-full sm:w-72", className)}>
    <span className="sr-only">{placeholder}</span>
    <span className="pointer-events-none absolute inset-y-0 left-3 inline-flex items-center">
      <SearchNormal1 size={16} color={gray[400]} />
    </span>
    <input
      type="search"
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition-shadow focus:border-brand-300 focus:ring-4 focus:ring-brand-600/10"
    />
  </label>
);

/** "Clear filters" text button shown when any filter is active. */
export const ClearFilters = ({ onClick }: { onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    className="h-9 rounded-lg px-2.5 text-sm font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-700"
  >
    Clear filters
  </button>
);
