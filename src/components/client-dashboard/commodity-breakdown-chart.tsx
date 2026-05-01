"use client";

import { useMemo, useState } from "react";
import { RingProgress, Skeleton } from "@mantine/core";
import { Calendar } from "iconsax-reactjs";
import { motion } from "framer-motion";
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
    <figure className="flex-1 flex flex-col rounded-2xl border border-gray-100 bg-white h-full p-4 gap-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="flex items-center justify-between">
        <span className="flex flex-col">
          <h3 className="text-base font-semibold tracking-tight text-[#0E1C43]">
            Commodity Breakdown
          </h3>
          <p className="text-xs text-[#667085]">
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
        <div className="flex items-center gap-3 w-full">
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
        <div className="flex items-center gap-3 w-full">
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            <RingProgress
              sections={items.map((item) => ({
                value: item.value,
                color: item.color,
                tooltip: item.name,
              }))}
              roundCaps
              thickness={18}
              size={240}
              label={
                <div className="flex flex-col items-center justify-center">
                  <h3 className="text-2xl font-bold tracking-tight text-[#0E1C43] tabular-nums">
                    {total.toFixed(0)}%
                  </h3>
                  <p className="text-[11px] uppercase tracking-wider text-[#667085] font-medium">
                    Total
                  </p>
                </div>
              }
            />
          </motion.div>
          <motion.div
            initial="hidden"
            animate="show"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.05 } },
            }}
            className="flex flex-col gap-2 flex-1 max-h-[250px] overflow-auto pr-1"
          >
            {items.map((item, idx) => (
              <motion.figure
                key={`${item.name}-${idx}`}
                variants={{
                  hidden: { opacity: 0, x: 8 },
                  show: { opacity: 1, x: 0 },
                }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ x: 2 }}
                className="p-2.5 rounded-xl flex items-center justify-between gap-2.5 border border-gray-100 bg-white hover:shadow-[0_4px_12px_-6px_rgba(16,24,40,0.12)] transition-shadow"
                style={{ backgroundColor: item.bgColor }}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full ring-2 ring-white"
                    style={{ backgroundColor: item.color }}
                  />
                  <p className="text-sm font-medium text-[#0E1C43]">
                    {item.name}
                  </p>
                </span>
                <p
                  className="text-sm font-semibold tabular-nums"
                  style={{ color: item.color }}
                >
                  {item.value}%
                </p>
              </motion.figure>
            ))}
          </motion.div>
        </div>
      )}
    </figure>
  );
};
