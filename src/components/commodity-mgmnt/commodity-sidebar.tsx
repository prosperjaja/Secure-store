"use client";

import { useMemo, useState } from "react";
import { Skeleton } from "@mantine/core";
import clsx from "clsx";

import { SearchField } from "../ui/filters";
import { useMyCommodities } from "../../hooks/commodities/use-my-commodities";
import { EmptyState } from "../shared/empty-state";
import { ClientCommodity } from "../../api/types/commodities";
import { formatQty, formatUnit } from "../../lib/format";

interface CommoditySidebarProps {
  selectedCommodityId: string | null;
  onSelectCommodity: (commodity: ClientCommodity) => void;
}

/** "12 / 20 MT available" when partly locked, otherwise just the total. */
const quantityLine = (c: ClientCommodity) => {
  const total = typeof c.totalQuantity === "number" ? c.totalQuantity : null;
  const available =
    typeof c.availableQuantity === "number" ? c.availableQuantity : null;
  if (total === null && available === null) return null;
  const unit = formatUnit(c.unit);
  const partial = total !== null && available !== null && available !== total;
  const figure = partial
    ? `${formatQty(available)} / ${formatQty(total)}`
    : formatQty(available ?? total);
  return `${figure}${unit ? ` ${unit}` : ""}${partial ? " available" : ""}`;
};

export const CommoditySidebar = ({
  selectedCommodityId,
  onSelectCommodity,
}: CommoditySidebarProps) => {
  const { data, isLoading, isError } = useMyCommodities();
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const list = data ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((c) => c.name?.toLowerCase().includes(q));
  }, [data, search]);

  const renderBody = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col gap-2 p-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} height={44} radius="md" />
          ))}
        </div>
      );
    }

    if (isError) {
      return (
        <EmptyState
          tone="error"
          compact
          title="Couldn't load commodities"
          description="Something went wrong loading your commodities."
        />
      );
    }

    if (filtered.length === 0) {
      return (
        <EmptyState
          compact
          title={search ? "No matches" : "Nothing stored yet"}
          description={
            search
              ? "Try a different name."
              : "Commodities you've deposited appear here."
          }
        />
      );
    }

    return (
      <ul className="flex flex-col gap-0.5 p-2">
        {filtered.map((commodity) => {
          const active = selectedCommodityId === commodity.id;
          const line = quantityLine(commodity);
          return (
            <li key={commodity.id}>
              <button
                type="button"
                aria-current={active ? "true" : undefined}
                onClick={() => onSelectCommodity(commodity)}
                className={clsx(
                  "flex w-full flex-col gap-0.5 rounded-lg px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30",
                  active ? "bg-brand-50" : "hover:bg-gray-50"
                )}
              >
                <span
                  className={clsx(
                    "truncate text-sm font-medium",
                    active ? "text-brand-800" : "text-gray-900"
                  )}
                >
                  {commodity.name}
                </span>
                {line && (
                  <span
                    className={clsx(
                      "text-xs tabular-nums",
                      active ? "text-brand-700" : "text-gray-500"
                    )}
                  >
                    {line}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <aside className="min-w-0 self-start rounded-xl border border-gray-200 bg-white shadow-xs">
      <div className="flex flex-col gap-3 border-b border-gray-100 p-4">
        <h2 className="text-base font-semibold tracking-tight text-gray-900">
          Your commodities
        </h2>
        <SearchField
          value={search}
          onChange={setSearch}
          placeholder="Search commodity"
          className="sm:w-full"
        />
      </div>
      <div className="max-h-[320px] overflow-y-auto lg:max-h-[calc(100vh-280px)]">
        {renderBody()}
      </div>
    </aside>
  );
};
