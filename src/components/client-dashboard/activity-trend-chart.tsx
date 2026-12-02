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
import {
  AXIS_INK,
  ChartLegend,
  GRID_INK,
  TooltipCard,
} from "../shared/analytics-ui";
import { Card } from "../ui/page";
import { chartPalette } from "../ui/tokens";

type SeriesKey = keyof Pick<
  MeActivityTrendBucket,
  "deposits" | "withdrawals" | "loans" | "trades"
>;

/** Four series stacked per bucket, in fixed palette order. */
const SERIES: { key: SeriesKey; label: string; color: string }[] = [
  { key: "deposits", label: "Deposits", color: chartPalette[0] },
  { key: "withdrawals", label: "Withdrawals", color: chartPalette[1] },
  { key: "loans", label: "Loans", color: chartPalette[2] },
  { key: "trades", label: "Trades", color: chartPalette[3] },
];

const RANGE_LABEL: Record<MeActivityTrendRange, string> = {
  "7d": "last 7 days",
  "1m": "last month",
  "3m": "last 3 months",
  "1y": "last year",
};

/** Month buckets are `YYYY-MM`, day buckets `YYYY-MM-DD` (see BE me.service). */
const bucketLabel = (key: string, granularity: string | undefined) => {
  const d = new Date(granularity === "month" ? `${key}-01T00:00:00` : `${key}T00:00:00`);
  if (Number.isNaN(d.getTime())) return key;
  if (granularity === "month") {
    // "Jan '26" at year boundaries, plain month otherwise — never "Jun 26",
    // which reads as a day.
    return d.getMonth() === 0
      ? `${d.toLocaleDateString("en-GB", { month: "short" })} '${String(d.getFullYear()).slice(2)}`
      : d.toLocaleDateString("en-GB", { month: "short" });
  }
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

const RANGE_STEPS: Record<MeActivityTrendRange, number> = {
  "7d": 7,
  "1m": 30,
  "3m": 3,
  "1y": 12,
};

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The backend only returns buckets that had activity. Fill every bucket in
 * the range (oldest → newest) so the time axis is continuous.
 */
const allBuckets = (range: MeActivityTrendRange, granularity?: string) => {
  const now = new Date();
  const steps = RANGE_STEPS[range];
  const keys: string[] = [];
  // `steps` buckets ending with the current one (12 months, 7 days, …),
  // so the first and last labels never repeat.
  for (let i = steps - 1; i >= 0; i--) {
    if (granularity === "month") {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      keys.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
    } else {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      keys.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
    }
  }
  return keys;
};

const sumBucket = (b: MeActivityTrendBucket): number =>
  (b.deposits ?? 0) + (b.withdrawals ?? 0) + (b.loans ?? 0) + (b.trades ?? 0);

type Row = { label: string } & Record<SeriesKey, number>;

const TrendTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { dataKey?: string | number; value?: number }[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <TooltipCard
      title={label}
      rows={SERIES.map((s) => ({
        label: s.label,
        color: s.color,
        value: String(payload.find((p) => p.dataKey === s.key)?.value ?? 0),
      }))}
    />
  );
};

export const ActivityTrendChart = () => {
  const [range, setRange] = useState<MeActivityTrendRange>("1y");
  const { data, isLoading, isError } = useMeActivityTrend(range);

  const series = useMemo(() => data?.series ?? [], [data?.series]);
  const total =
    typeof data?.total === "number"
      ? data.total
      : series.reduce((acc, b) => acc + sumBucket(b), 0);

  const rows: Row[] = useMemo(() => {
    const byKey = new Map(series.map((b) => [b.bucket, b]));
    return allBuckets(range, data?.granularity).map((key) => {
      const b = byKey.get(key);
      return {
        label: bucketLabel(key, data?.granularity),
        deposits: b?.deposits ?? 0,
        withdrawals: b?.withdrawals ?? 0,
        loans: b?.loans ?? 0,
        trades: b?.trades ?? 0,
      };
    });
  }, [series, range, data?.granularity]);

  const isEmpty = !isLoading && !isError && series.length === 0;

  return (
    <Card
      title="Activity trend"
      description={
        isLoading || isError ? (
          "Deposits, withdrawals, loans and trades over time"
        ) : (
          <>
            <span className="font-medium text-gray-900 tabular-nums">
              {total.toLocaleString()}
            </span>{" "}
            activities in the {RANGE_LABEL[range]}
          </>
        )
      }
      actions={<ChartFilter value={range} onChange={setRange} />}
      bodyClassName="flex flex-col gap-4"
    >
      {!isLoading && !isError && !isEmpty && (
        <ChartLegend
          items={SERIES.map((s) => ({ label: s.label, color: s.color }))}
        />
      )}

      <div className="h-[260px] w-full">
        {isLoading ? (
          <Skeleton height="100%" radius="md" />
        ) : isError ? (
          <EmptyState
            tone="error"
            compact
            title="Couldn't load activity trend"
            description="Something went wrong loading your activity for this range."
          />
        ) : isEmpty ? (
          <EmptyState
            compact
            title="No activity in this range"
            description="Deposits, withdrawals, loans and trades appear here as they happen."
          />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows}
              margin={{ top: 8, right: 4, bottom: 0, left: -16 }}
              barCategoryGap="28%"
            >
              <CartesianGrid stroke={GRID_INK} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: AXIS_INK, fontSize: 11 }}
                axisLine={{ stroke: GRID_INK }}
                tickLine={false}
                interval={rows.length <= 13 ? 0 : "preserveStartEnd"}
                minTickGap={8}
              />
              <YAxis
                tick={{ fill: AXIS_INK, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={36}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(21,26,23,0.04)" }}
                content={<TrendTooltip />}
              />
              {SERIES.map((s) => (
                <Bar
                  key={s.key}
                  name={s.label}
                  dataKey={s.key}
                  stackId="activity"
                  fill={s.color}
                  stroke="#fff"
                  strokeWidth={1.5}
                  radius={[3, 3, 0, 0]}
                  maxBarSize={28}
                  animationDuration={700}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
};
