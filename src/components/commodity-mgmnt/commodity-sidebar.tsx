"use client";

import { useMemo, useState } from "react";
import { Box1, SearchNormal } from "iconsax-reactjs";
import { Skeleton } from "@mantine/core";
import clsx from "clsx";
import { motion } from "framer-motion";

import { TextInput } from "../ui/mantine/TextInput";
import { useMyCommodities } from "../../hooks/commodities/use-my-commodities";
import { EmptyState } from "../shared/empty-state";
import { ClientCommodity } from "../../api/types/commodities";
import { formatUnit } from "../request-withdrawal/fee-utils";

interface CommoditySidebarProps {
  selectedCommodityId: string | null;
  onSelectCommodity: (commodity: ClientCommodity) => void;
}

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
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} height={48} radius="md" />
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
          description="We hit a snag fetching your commodities."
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
              ? "Try a different keyword."
              : "Commodities you've deposited will show up here."
          }
        />
      );
    }

    return (
      <div className="flex flex-col gap-1">
        {filtered.map((commodity) => {
          const active = selectedCommodityId === commodity.id;
          return (
            <button
              key={commodity.id}
              type="button"
              onClick={() => onSelectCommodity(commodity)}
              className={clsx(
                "relative px-3 py-2.5 text-left rounded-xl transition-all cursor-pointer flex items-center gap-2.5 group",
                active
                  ? "bg-white shadow-[0_2px_8px_-2px_rgba(56,80,217,0.18),0_1px_2px_rgba(16,24,40,0.04)] border border-[#E0DDFF]"
                  : "border border-transparent hover:bg-white/60 hover:border-gray-100"
              )}
            >
              {active && (
                <motion.span
                  layoutId="commodity-sidebar-accent"
                  className="absolute left-0 top-1/2 -translate-y-1/2 h-7 w-1 rounded-r-full bg-gradient-to-b from-[#3850d9] to-[#7a4cff]"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <span
                className={clsx(
                  "inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors shrink-0",
                  active
                    ? "bg-gradient-to-br from-[#EEF2FF] to-[#F4F3FF] text-[#3850d9]"
                    : "bg-gray-100 text-[#667085] group-hover:bg-[#EEF2FF] group-hover:text-[#3850d9]"
                )}
              >
                <Box1 size={16} color="currentColor" variant="Bold" />
              </span>
              <div className="flex-1 flex flex-col gap-0.5 min-w-0">
                <span
                  className={clsx(
                    "text-sm font-semibold truncate",
                    active ? "text-[#101828]" : "text-[#344054]"
                  )}
                >
                  {commodity.name}
                </span>
                {(() => {
                  const total =
                    typeof commodity.totalQuantity === "number"
                      ? commodity.totalQuantity
                      : null;
                  const available =
                    typeof commodity.availableQuantity === "number"
                      ? commodity.availableQuantity
                      : null;
                  const unit = formatUnit(commodity.unit);
                  if (total === null && available === null) return null;
                  const isPartial =
                    total !== null &&
                    available !== null &&
                    available !== total;
                  const primary = isPartial
                    ? `${(available ?? 0).toLocaleString()} / ${total!.toLocaleString()}`
                    : `${(available ?? total ?? 0).toLocaleString()}`;
                  return (
                    <span className="flex items-center gap-1.5 text-[11px] text-[#667085]">
                      <span className="tabular-nums">{primary}</span>
                      {unit && (
                        <span
                          className={clsx(
                            "inline-flex items-center px-1 py-px rounded text-[9px] font-bold uppercase tracking-wider ring-1 ring-inset",
                            active
                              ? "bg-[#F4F3FF] text-[#5925DC] ring-[#E0DDFF]"
                              : "bg-gray-50 text-[#475467] ring-gray-200"
                          )}
                        >
                          {unit}
                        </span>
                      )}
                      {isPartial && (
                        <span className="text-[10px] text-[#98A2B3]">
                          available
                        </span>
                      )}
                    </span>
                  );
                })()}
              </div>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <aside className="relative w-[280px] bg-gradient-to-b from-white via-[#FAFAFC] to-[#F4F3FF]/30 border-r border-gray-100 flex flex-col gap-4 p-5 z-10">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-sm font-bold tracking-tight text-[#101828]">
          Manage your commodities
        </h2>
        <p className="text-xs text-[#667085] leading-relaxed">
          Select a commodity to view its receipts and detailed information.
        </p>
      </div>

      <TextInput
        variant="default"
        placeholder="Search commodity"
        leftSection={<SearchNormal size={16} color="#667085" />}
        value={search}
        onChange={(e) => setSearch(e.currentTarget.value)}
        classNames={{
          input: "!h-10 !pl-10 !text-sm !bg-white",
        }}
      />

      {renderBody()}
    </aside>
  );
};
