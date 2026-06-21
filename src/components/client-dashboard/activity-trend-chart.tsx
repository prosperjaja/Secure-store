"use client";

import { useMemo, useState } from "react";
import { Skeleton } from "@mantine/core";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ChartFilter } from "./chart-filter";
import { useMeActivityTrend } from "../../hooks/me/use-me-activity-trend";
import {
  MeActivityTrendBucket,
  MeActivityTrendRange,
} from "../../api/types/me";
import { EmptyState } from "../shared/empty-state";

/**
 * Four series rendered as a grouped bar chart per bucket. Each series has
 * its own brand-aligned palette + vertical gradient so the bars feel
 * elevated rather than flat slabs. Gradient ids are referenced by Bar
 * `fill="url(#…)"` below.
 */
const SERIES: {
  key: keyof Pick<
    MeActivityTrendBucket,
    "deposits" | "withdrawals" | "loans" | "trades"
  >;
  label: string;
  color: string;
  /** Brighter top stop for the vertical gradient. */
  topStop: string;
  /** Darker bottom stop. */
  bottomStop: string;
  gradientId: string;
}[] = [
  {
    key: "deposits",
    label: "Deposits",
    color: "#12B76A",
    topStop: "#32D583",
    bottomStop: "#12B76A",
    gradientId: "client-trend-deposits",
  },
  {
    key: "withdrawals",
    label: "Withdrawals",
    color: "#F04438",
    topStop: "#F97066",
    bottomStop: "#F04438",
    gradientId: "client-trend-withdrawals",
  },
  {
    key: "loans",
    label: "Loans",
    color: "#F79009",
    topStop: "#FDB022",
    bottomStop: "#F79009",
    gradientId: "client-trend-loans",
  },
  {
    key: "trades",
    label: "Trades",
    color: "#7a4cff",
    topStop: "#9b75ff",
    bottomStop: "#5925DC",
    gradientId: "client-trend-trades",
  },
];

const formatBucket = (
  value: string,
  granularity: string | undefined
): string => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  if (granularity === "month") {
    return d.toLocaleDateString(undefined, {
      month: "short",
      year: "2-digit",
    });
  }
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const sumBucket = (b: MeActivityTrendBucket): number =>
  (b.deposits ?? 0) +
  (b.withdrawals ?? 0) +
  (b.loans ?? 0) +
  (b.trades ?? 0);

export const ActivityTrendChart = () => {
  const [range, setRange] = useState<MeActivityTrendRange>("1y");
  const { data, isLoading, isError } = useMeActivityTrend(range);

  const series = data?.series ?? [];
  const total =
    typeof data?.total === "number"
      ? data.total
      : series.reduce((acc, b) => acc + sumBucket(b), 0);

  // Pre-format bucket labels once so Recharts only has to render them.
  const rows = useMemo(
    () =>
      series.map((b) => ({
        bucket: b.bucket,
        label: formatBucket(b.bucket, data?.granularity),
        deposits: b.deposits ?? 0,
        withdrawals: b.withdrawals ?? 0,
        loans: b.loans ?? 0,
        trades: b.trades ?? 0,
      })),
    [series, data?.granularity]
  );

  const isEmpty = !isLoading && !isError && series.length === 0;

  return (
    <figure className="flex-1 flex flex-col rounded-2xl border bg-white border-gray-100 h-full p-4 gap-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <span className="flex flex-col gap-0.5">
          <h3 className="text-base font-semibold tracking-tight text-[#0E1C43]">
            Activity Trend
          </h3>
          {isLoading ? (
            <Skeleton height={16} width={140} />
          ) : (
            <p className="text-xs text-[#667085]">
              <span className="text-xl font-bold text-[#0E1C43] leading-none mr-1.5 tabular-nums tracking-tight">
                {total.toLocaleString()}
              </span>
              total activities ({range.toUpperCase()})
            </p>
          )}
        </span>
        <ChartFilter value={range} onChange={setRange} />
      </div>

      {/* Legend — small rounded swatches matching the bar colour. */}
      {!isLoading && !isError && !isEmpty && (
        <div className="flex items-center gap-3 flex-wrap">
          {SERIES.map((s) => (
            <span
              key={s.key}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#475467]"
            >
              <span
                className="w-2.5 h-2.5 rounded-[3px]"
                style={{ background: s.color }}
              />
              {s.label}
            </span>
          ))}
        </div>
      )}

      <div className="flex-1 w-full min-h-[200px]">
        {isLoading ? (
          <Skeleton height="100%" radius="md" />
        ) : isError ? (
          <EmptyState
            tone="error"
            compact
            title="Couldn't load activity trend"
            description="We hit a snag pulling your activity for this range."
          />
        ) : isEmpty ? (
          <EmptyState
            compact
            title="No activity yet for this range"
            description="Deposits, withdrawals, loans and trades will show up here over time."
          />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows}
              margin={{ top: 8, right: 8, bottom: 0, left: -12 }}
              barGap={2}
              barCategoryGap="22%"
            >
              <defs>
                {SERIES.map((s) => (
                  <linearGradient
                    key={s.gradientId}
                    id={s.gradientId}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor={s.topStop} stopOpacity={1} />
                    <stop
                      offset="100%"
                      stopColor={s.bottomStop}
                      stopOpacity={0.82}
                    />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid
                strokeDasharray="3 4"
                stroke="#EAECF0"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: "#98A2B3", fontSize: 11 }}
                axisLine={{ stroke: "#EAECF0" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#98A2B3", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={36}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(16,24,40,0.04)" }}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #EAECF0",
                  boxShadow: "0 12px 32px -12px rgba(16,24,40,0.18)",
                  fontSize: 12,
                }}
                labelStyle={{
                  color: "#101828",
                  fontWeight: 700,
                  marginBottom: 4,
                }}
                itemStyle={{ color: "#344054", fontWeight: 600 }}
              />
              {SERIES.map((s) => (
                <Bar
                  key={s.key}
                  name={s.label}
                  dataKey={s.key}
                  fill={`url(#${s.gradientId})`}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={22}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </figure>
  );
};
