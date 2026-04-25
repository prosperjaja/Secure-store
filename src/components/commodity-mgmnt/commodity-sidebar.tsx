"use client";

import { useMemo, useState } from "react";
import { SearchNormal } from "iconsax-reactjs";
import { Skeleton } from "@mantine/core";
import clsx from "clsx";

import { TextInput } from "../ui/mantine/TextInput";
import { useMyCommodities } from "../../hooks/commodities/use-my-commodities";
import { EmptyState } from "../shared/empty-state";
import { ClientCommodity } from "../../api/types/commodities";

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
            <Skeleton key={idx} height={40} radius="md" />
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
        {filtered.map((commodity) => (
          <button
            key={commodity.id}
            type="button"
            onClick={() => onSelectCommodity(commodity)}
            className={clsx(
              "px-4 py-3 text-left text-sm font-medium rounded-lg transition-colors cursor-pointer flex items-center justify-between gap-2",
              selectedCommodityId === commodity.id
                ? "bg-[#F3F4F6] text-[#101828]"
                : "text-[#667085] hover:bg-[#F9FAFB]"
            )}
          >
            <span>{commodity.name}</span>
            {typeof commodity.totalQuantity === "number" && (
              <span className="text-xs text-[#98A2B3]">
                {commodity.totalQuantity.toLocaleString()}
                {commodity.unit ? ` ${commodity.unit}` : ""}
              </span>
            )}
          </button>
        ))}
      </div>
    );
  };

  return (
    <aside className="w-[280px] bg-[#FAFAFA] border-r border-[#E5E7EB] flex flex-col gap-4 p-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-[#101828]">
          Manage your commodities
        </h2>
        <p className="text-xs text-[#667085]">
          Select a commodity to view its receipts and detailed information.
        </p>
      </div>

      <TextInput
        variant="default"
        placeholder="Search commodity"
        leftSection={<SearchNormal size={18} color="#667085" />}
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
