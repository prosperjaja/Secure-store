"use client";

import { useMemo, useState } from "react";
import { RingProgress, Skeleton } from "@mantine/core";
import { Calendar } from "iconsax-reactjs";
import { Select } from "../ui/mantine/select";
import { useCommodityBreakdown } from "../../hooks/dashboard/use-commodity-breakdown";
import { CommodityBreakdownPeriod } from "../../api/types/dashboard";
import { EmptyState } from "../shared/empty-state";

const DONUT_COLORS = [
  "#4A3AFF",
  "#2D5BFF",
  "#93AAFD",
  "#C6D2FD",
  "#7AB4FF",
  "#B07AFF",
];
const LEGEND_BG = ["#f3f7fd", "#ecf7f1", "#fcf3c8", "#f5f5f5", "#fdf2f8", "#f3fff0"];

const periodOptions: { value: CommodityBreakdownPeriod; label: string }[] = [
  { value: "this_month", label: "This Month" },
  { value: "this_year", label: "This Year" },
];

export const CommodityBreakdownChart = () => {
  const [period, setPeriod] = useState<CommodityBreakdownPeriod>("this_month");
  const { data, isLoading, isError } = useCommodityBreakdown(period);

  const items = useMemo(
    () =>
      (data ?? []).map((item, idx) => ({
        name: item.commodityName,
        value: item.percentage,
        color: DONUT_COLORS[idx % DONUT_COLORS.length],
        bgColor: LEGEND_BG[idx % LEGEND_BG.length],
      })),
    [data]
  );

  const total = items.reduce((acc, it) => acc + (it.value || 0), 0);
  const isEmpty = !isLoading && !isError && items.length === 0;

  return (
    <figure className="flex-1 flex flex-col rounded-lg border border-gray-200 bg-white h-full p-3 gap-2.5">
      <div className="flex items-center justify-between">
        <span className="flex flex-col">
          <h3 className="text-lg font-medium text-[#0E1C43]">
            Commodity Breakdown
          </h3>
          <p className="text-xs text-[#0E1C43]">
            Distribution of warehouse inventory
          </p>
        </span>
        <Select
          placeholder="This Month"
          rightSection={<Calendar size={16} color="#0E1C43" />}
          value={period}
          onChange={(v) => v && setPeriod(v as CommodityBreakdownPeriod)}
          data={periodOptions}
          allowDeselect={false}
        />
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2.5 w-full">
          <Skeleton circle height={250} />
          <div className="flex flex-col gap-2.5 flex-1">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} height={40} radius="md" />
            ))}
          </div>
        </div>
      ) : isError ? (
        <EmptyState
          tone="error"
          compact
          title="Couldn't load commodity breakdown"
          description="We hit a snag fetching this chart."
        />
      ) : isEmpty ? (
        <EmptyState
          compact
          title="No commodities stored yet"
          description="Your breakdown will appear here once deposits are recorded."
        />
      ) : (
        <div className="flex items-center gap-2.5 w-full">
          <RingProgress
            sections={items.map((item) => ({
              value: item.value,
              color: item.color,
              tooltip: item.name,
            }))}
            roundCaps
            thickness={20}
            size={250}
            label={
              <div className="flex flex-col items-center justify-center">
                <h3 className="text-sm font-medium text-[#0E1C43]">
                  {total.toFixed(0)}%
                </h3>
                <p className="text-xs text-[#0E1C43]">Total</p>
              </div>
            }
          />
          <div className="flex flex-col gap-2.5 flex-1 max-h-[250px] overflow-auto">
            {items.map((item, idx) => (
              <figure
                key={`${item.name}-${idx}`}
                className="p-2 rounded-lg flex items-center justify-between gap-2.5 border border-gray-200"
                style={{ backgroundColor: item.bgColor }}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <p className="text-sm font-medium text-[#0E1C43]">
                    {item.name}
                  </p>
                </span>
                <p
                  className="text-sm font-medium"
                  style={{ color: item.color }}
                >
                  {item.value}%
                </p>
              </figure>
            ))}
          </div>
        </div>
      )}
    </figure>
  );
};
