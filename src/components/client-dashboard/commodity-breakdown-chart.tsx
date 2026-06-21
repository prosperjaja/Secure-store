"use client";

import { useMemo, useState } from "react";
import { RingProgress, Skeleton } from "@mantine/core";
import { Box1, Calendar } from "iconsax-reactjs";
import { motion } from "framer-motion";
import { Select } from "../ui/mantine/select";
import { useCommodityBreakdown } from "../../hooks/dashboard/use-commodity-breakdown";
import { CommodityBreakdownPeriod } from "../../api/types/dashboard";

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

const toNumber = (q?: number | string): number => {
  if (typeof q === "number") return Number.isFinite(q) ? q : 0;
  if (typeof q === "string" && q.trim() !== "") {
    const parsed = Number(q);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

export const CommodityBreakdownChart = () => {
  const [period, setPeriod] = useState<CommodityBreakdownPeriod>("this_month");
  const { data, isLoading, isError } = useCommodityBreakdown(period);

  // Backend ships `{ name, quantity }` per commodity — percentages are
  // computed FE-side off the total. Legacy `{ commodityName, percentage }`
  // is tolerated so a pre-migration fixture still renders.
  const items = useMemo(() => {
    const raw = data ?? [];
    const sumQuantity = raw.reduce(
      (acc, item) => acc + toNumber(item.quantity),
      0
    );

    return raw
      .map((item, idx) => {
        const name = item.name ?? item.commodityName ?? "—";
        const quantity = toNumber(item.quantity);
        const percentage =
          typeof item.percentage === "number"
            ? item.percentage
            : sumQuantity > 0
            ? (quantity / sumQuantity) * 100
            : 0;
        return {
          name,
          quantity,
          unit: item.unit ?? undefined,
          percentage,
          color: DONUT_COLORS[idx % DONUT_COLORS.length],
          bgColor: LEGEND_BG[idx % LEGEND_BG.length],
        };
      })
      .filter((item) => item.quantity > 0 || item.percentage > 0);
  }, [data]);

  // Largest slice for the centre label — more useful than "100%".
  const largest = items.reduce<typeof items[number] | null>(
    (acc, it) => (acc && acc.percentage >= it.percentage ? acc : it),
    null
  );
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
        // Designed error state — matches the empty state's visual rhythm
        // so the panel never collapses to a tiny inline EmptyState block.
        <BreakdownPlaceholder
          tone="error"
          title="Couldn't load this breakdown"
          description="We hit a snag fetching the chart. Try again in a moment."
        />
      ) : isEmpty ? (
        // A real "no data" state with a ghost ring + dimmed legend rows so
        // the panel keeps the same footprint instead of shrinking to a
        // text blurb. Reads as "ready to fill in" rather than broken.
        <BreakdownPlaceholder
          title="No commodities yet"
          description="Once a deposit is recorded for this period, the split will appear here."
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
                value: item.percentage,
                color: item.color,
                tooltip: `${item.name} · ${item.percentage.toFixed(0)}%`,
              }))}
              roundCaps
              thickness={18}
              size={240}
              label={
                <div className="flex flex-col items-center justify-center px-3">
                  {largest && (
                    <>
                      <p className="text-[10px] uppercase tracking-[0.12em] text-[#667085] font-bold">
                        Top
                      </p>
                      <h3 className="text-2xl font-bold tracking-tight text-[#0E1C43] tabular-nums leading-none mt-0.5">
                        {largest.percentage.toFixed(0)}%
                      </h3>
                      <p className="text-[11px] text-[#475467] font-semibold truncate max-w-[120px] mt-0.5">
                        {largest.name}
                      </p>
                    </>
                  )}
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
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full ring-2 ring-white shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="flex flex-col leading-tight min-w-0">
                    <p className="text-sm font-medium text-[#0E1C43] truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-[#667085] tabular-nums">
                      {item.quantity.toLocaleString()}
                      {item.unit ? ` ${item.unit}` : ""}
                    </p>
                  </span>
                </span>
                <p
                  className="text-sm font-semibold tabular-nums shrink-0"
                  style={{ color: item.color }}
                >
                  {item.percentage.toFixed(0)}%
                </p>
              </motion.figure>
            ))}
          </motion.div>
        </div>
      )}
    </figure>
  );
};

/**
 * Placeholder that mirrors the chart's footprint — ghost ring + dimmed
 * legend rows on the right — so the panel doesn't collapse to a one-line
 * EmptyState when there's no data or the request errored. Renders the
 * same shape so the dashboard layout stays stable, with copy that
 * communicates intent.
 */
const BreakdownPlaceholder = ({
  title,
  description,
  tone = "neutral",
}: {
  title: string;
  description: string;
  tone?: "neutral" | "error";
}) => {
  const ringColor = tone === "error" ? "#FECDCA" : "#E0DDFF";
  const ringBg = tone === "error" ? "#FEF3F2" : "#F4F3FF";
  const iconColor = tone === "error" ? "#B42318" : "#5925DC";
  const iconBg = tone === "error" ? "bg-[#FEF3F2]" : "bg-[#F4F3FF]";

  return (
    <div className="flex items-center gap-3 w-full">
      {/* Ghost ring on the left — same size as the live RingProgress so
          the panel keeps a constant footprint. */}
      <div className="relative shrink-0">
        <RingProgress
          sections={[{ value: 100, color: ringBg }]}
          thickness={18}
          size={240}
          label={
            <div className="flex flex-col items-center justify-center gap-2 px-3 text-center">
              <span
                className={`inline-flex items-center justify-center w-9 h-9 rounded-xl ${iconBg} ring-1 ring-inset`}
                style={{ boxShadow: `inset 0 0 0 1px ${ringColor}` }}
              >
                <Box1 size={18} color={iconColor} variant="Bold" />
              </span>
              <p
                className="text-[11px] uppercase tracking-[0.12em] font-bold"
                style={{ color: iconColor }}
              >
                {tone === "error" ? "Retry needed" : "Empty"}
              </p>
            </div>
          }
        />
      </div>

      {/* Soft legend skeleton on the right with the actual copy below it. */}
      <div className="flex flex-col gap-2 flex-1 min-w-0">
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className="p-2.5 rounded-xl flex items-center gap-2.5 border border-dashed border-gray-200 bg-gray-50/60"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-gray-200" />
            <span className="h-2.5 rounded-full bg-gray-200 flex-1" />
          </div>
        ))}
        <div className="mt-1 px-1.5 flex flex-col">
          <p className="text-sm font-semibold text-[#101828] leading-tight">
            {title}
          </p>
          <p className="text-xs text-[#667085] leading-relaxed mt-0.5">
            {description}
          </p>
        </div>
      </div>
    </div>
  );
};
