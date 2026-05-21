"use client";

import { useMemo, useState } from "react";
import { Skeleton } from "@mantine/core";
import { motion } from "framer-motion";

import { ChartFilter } from "./chart-filter";
import { useMeActivityTrend } from "../../hooks/me/use-me-activity-trend";
import {
  MeActivityTrendBucket,
  MeActivityTrendRange,
} from "../../api/types/me";
import { EmptyState } from "../shared/empty-state";

const WIDTH = 640;
const HEIGHT = 240;
const PADDING_X = 36;
const PADDING_Y = 28;
const GRID_LINES = 4;

const SERIES: {
  key: keyof Pick<
    MeActivityTrendBucket,
    "deposits" | "withdrawals" | "loans" | "trades"
  >;
  label: string;
  stroke: string;
  fill: string;
}[] = [
  {
    key: "deposits",
    label: "Deposits",
    stroke: "#12B76A",
    fill: "rgba(18,183,106,0.18)",
  },
  {
    key: "withdrawals",
    label: "Withdrawals",
    stroke: "#F04438",
    fill: "rgba(240,68,56,0.16)",
  },
  {
    key: "loans",
    label: "Loans",
    stroke: "#F79009",
    fill: "rgba(247,144,9,0.16)",
  },
  {
    key: "trades",
    label: "Trades",
    stroke: "#7a4cff",
    fill: "rgba(122,76,255,0.16)",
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

  const { paths, max, xAt, yAt } = useMemo(() => {
    if (series.length === 0) {
      return {
        paths: [] as { line: string; area: string; stroke: string; fill: string; label: string; key: string }[],
        max: 0,
        xAt: () => 0,
        yAt: () => 0,
      };
    }

    const maxValue = Math.max(
      1,
      ...series.flatMap((b) =>
        SERIES.map((s) => (b[s.key] as number | undefined) ?? 0)
      )
    );
    const chartWidth = WIDTH - PADDING_X * 2;
    const chartHeight = HEIGHT - PADDING_Y * 2;
    const stepX = series.length <= 1 ? 0 : chartWidth / (series.length - 1);

    const xAt = (i: number) => PADDING_X + i * stepX;
    const yAt = (v: number) =>
      PADDING_Y + chartHeight * (1 - v / maxValue);

    const paths = SERIES.map((s) => {
      const line = series
        .map((b, i) => {
          const v = (b[s.key] as number | undefined) ?? 0;
          const cmd = i === 0 ? "M" : "L";
          return `${cmd}${xAt(i).toFixed(2)},${yAt(v).toFixed(2)}`;
        })
        .join(" ");
      const baseline = (HEIGHT - PADDING_Y).toFixed(2);
      const area = `${line} L${xAt(series.length - 1).toFixed(2)},${baseline} L${xAt(0).toFixed(2)},${baseline} Z`;
      return {
        key: s.key,
        line,
        area,
        stroke: s.stroke,
        fill: s.fill,
        label: s.label,
      };
    });

    return { paths, max: maxValue, xAt, yAt };
  }, [series]);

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

      {/* Legend */}
      {!isLoading && !isError && !isEmpty && (
        <div className="flex items-center gap-3 flex-wrap">
          {SERIES.map((s) => (
            <span
              key={s.key}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#475467]"
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ background: s.stroke }}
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
          <svg
            key={range}
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            preserveAspectRatio="none"
            className="w-full h-full"
          >
            {/* Horizontal grid + y-axis labels */}
            {Array.from({ length: GRID_LINES + 1 }).map((_, i) => {
              const y = PADDING_Y + ((HEIGHT - PADDING_Y * 2) / GRID_LINES) * i;
              const label = Math.round(max * (1 - i / GRID_LINES));
              return (
                <g key={i}>
                  <line
                    x1={PADDING_X}
                    x2={WIDTH - PADDING_X}
                    y1={y}
                    y2={y}
                    stroke="#EAECF0"
                    strokeDasharray="3 4"
                  />
                  <text
                    x={PADDING_X - 6}
                    y={y + 3}
                    fontSize="9"
                    fill="#98A2B3"
                    textAnchor="end"
                  >
                    {label}
                  </text>
                </g>
              );
            })}

            {/* Per-series area + line */}
            {paths.map((p, idx) => (
              <g key={p.key}>
                {p.area && (
                  <motion.path
                    d={p.area}
                    fill={p.fill}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.6, delay: 0.3 + idx * 0.1 }}
                  />
                )}
                {p.line && (
                  <motion.path
                    d={p.line}
                    fill="none"
                    stroke={p.stroke}
                    strokeWidth={2.25}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{
                      duration: 1.0,
                      ease: [0.22, 1, 0.36, 1],
                      delay: idx * 0.08,
                    }}
                  />
                )}
              </g>
            ))}

            {/* Data points for the first series (deposits) — keep the chart
                from looking flat at low counts without crowding it. */}
            {series.map((b, i) => {
              const v = (b.deposits ?? 0) as number;
              return (
                <motion.circle
                  key={`${b.bucket}-${i}`}
                  cx={xAt(i)}
                  cy={yAt(v)}
                  r={2.5}
                  fill="#fff"
                  stroke={SERIES[0].stroke}
                  strokeWidth={2}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    duration: 0.25,
                    delay: 0.5 + i * (0.6 / Math.max(series.length, 1)),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <title>
                    {formatBucket(b.bucket, data?.granularity)} —{" "}
                    {sumBucket(b)} total
                  </title>
                </motion.circle>
              );
            })}

            {/* X-axis labels (first / mid / last to avoid crowding) */}
            {series.length > 0 &&
              [0, Math.floor(series.length / 2), series.length - 1]
                .filter((i, idx, arr) => arr.indexOf(i) === idx)
                .map((i) => (
                  <text
                    key={`xl-${i}`}
                    x={xAt(i)}
                    y={HEIGHT - 4}
                    fontSize="9"
                    fill="#98A2B3"
                    textAnchor="middle"
                  >
                    {formatBucket(series[i].bucket, data?.granularity)}
                  </text>
                ))}
          </svg>
        )}
      </div>
    </figure>
  );
};
