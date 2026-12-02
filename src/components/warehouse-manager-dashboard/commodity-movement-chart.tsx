"use client";

import { useMemo, useState } from "react";
import { bucketKeys, fillBuckets } from "../../lib/series";
import { MultiSelect, Select } from "@mantine/core";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  WmMovementBucket,
  WmMovementGranularity,
  WmMovementPeriod,
} from "../../api/types/wm";
import { useWmMovement } from "../../hooks/wm/use-wm-movement";
import { useWmCommodities } from "../../hooks/wm/use-wm-commodities";
import { EmptyState } from "../shared/empty-state";
import { PillTabs } from "../shared/collateral-ui";
import { AXIS_INK, GRID_INK } from "../shared/analytics-ui";
import { Card } from "../ui/page";
import { chartPalette, gray } from "../ui/tokens";

const PERIOD_OPTIONS: { value: WmMovementPeriod; label: string }[] = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "6m", label: "6M" },
  { value: "1y", label: "1Y" },
  { value: "ytd", label: "YTD" },
  { value: "all", label: "All" },
];

const GRANULARITY_OPTIONS: { value: WmMovementGranularity; label: string }[] = [
  { value: "day", label: "Daily" },
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
  { value: "quarter", label: "Quarterly" },
  { value: "year", label: "Yearly" },
];

/**
 * Sensible granularity for each period — what the backend would pick if you
 * asked it. We mirror it client-side so changing the period also moves the
 * granularity to something readable. The user can still override.
 */
const DEFAULT_GRANULARITY: Record<WmMovementPeriod, WmMovementGranularity> = {
  "7d": "day",
  "30d": "day",
  "90d": "week",
  "6m": "month",
  "1y": "month",
  ytd: "month",
  all: "quarter",
  custom: "month",
};

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * Short bucket label for the x-axis. Bucket keys are sortable, but they're
 * not display-friendly — convert "2026-05" → "May", "2026-W21" → "W21",
 * "2026-Q2" → "Q2", "2026-05-21" → "May 21", "2026" → "2026".
 */
const formatBucketShort = (
  bucket: string,
  granularity: WmMovementGranularity
): string => {
  switch (granularity) {
    case "day": {
      const [, mm, dd] = bucket.split("-");
      if (!mm || !dd) return bucket;
      const monthIdx = Number(mm) - 1;
      return `${MONTH_NAMES[monthIdx] ?? mm} ${Number(dd)}`;
    }
    case "week": {
      const [, week] = bucket.split("-W");
      return week ? `W${week}` : bucket;
    }
    case "month": {
      const [, mm] = bucket.split("-");
      const monthIdx = mm ? Number(mm) - 1 : -1;
      return MONTH_NAMES[monthIdx] ?? bucket;
    }
    case "quarter": {
      const [, q] = bucket.split("-");
      return q ?? bucket;
    }
    case "year":
      return bucket;
    default:
      return bucket;
  }
};

/** Longer label for tooltip — includes the year so context never disappears. */
const formatBucketLong = (
  bucket: string,
  granularity: WmMovementGranularity
): string => {
  const year = bucket.slice(0, 4);
  switch (granularity) {
    case "day": {
      const [, mm, dd] = bucket.split("-");
      if (!mm || !dd) return bucket;
      return `${MONTH_NAMES[Number(mm) - 1] ?? mm} ${Number(dd)}, ${year}`;
    }
    case "week": {
      const [, week] = bucket.split("-W");
      return week ? `Week ${week}, ${year}` : bucket;
    }
    case "month": {
      const [, mm] = bucket.split("-");
      return `${MONTH_NAMES[Number(mm) - 1] ?? mm} ${year}`;
    }
    case "quarter": {
      const [, q] = bucket.split("-");
      return q ? `${q} ${year}` : bucket;
    }
    case "year":
      return year;
    default:
      return bucket;
  }
};

export const CommodityMovementChart = () => {
  const [period, setPeriod] = useState<WmMovementPeriod>("6m");
  const [granularity, setGranularity] = useState<WmMovementGranularity>(
    DEFAULT_GRANULARITY["6m"]
  );
  const [granularityTouched, setGranularityTouched] = useState(false);
  const [commodityIds, setCommodityIds] = useState<string[]>([]);

  const commoditiesQuery = useWmCommodities();
  const commodityOptions = useMemo(
    () =>
      (commoditiesQuery.data ?? []).map((c) => ({
        value: c.id,
        label: c.name ?? c.id,
      })),
    [commoditiesQuery.data]
  );

  const params = useMemo(
    () => ({
      period,
      granularity,
      ...(commodityIds.length > 0 ? { commodityIds } : {}),
    }),
    [period, granularity, commodityIds]
  );

  const { data, isLoading } = useWmMovement(params);
  const rows = useMemo(() => {
    const raw = data?.data ?? [];
    // The endpoint only returns buckets with movement; rebuild the full
    // axis between the window bounds so quiet periods show as zero.
    // `from` is null for period=all; then keep the backend's own buckets.
    const from = data?.meta?.from ? new Date(data.meta.from) : null;
    const to = data?.meta?.to ? new Date(data.meta.to) : new Date();
    const keys =
      from && !Number.isNaN(from.getTime())
        ? bucketKeys(from, to, granularity)
        : raw.map((b: WmMovementBucket) => b.bucket);
    return fillBuckets(
      raw,
      (b: WmMovementBucket) => b.bucket,
      keys,
      (bucket) => ({ bucket, deposits: 0, withdrawals: 0 })
    ).map((b: WmMovementBucket) => ({
      bucket: b.bucket,
      label: formatBucketShort(b.bucket, granularity),
      deposits: b.deposits ?? 0,
      withdrawals: b.withdrawals ?? 0,
    }));
  }, [data, granularity]);

  const handlePeriodChange = (next: WmMovementPeriod) => {
    setPeriod(next);
    // Auto-move granularity to a sensible default unless the user has
    // explicitly picked one. Once they touch the granularity control, we
    // respect that choice and stop reacting to period changes.
    if (!granularityTouched) {
      setGranularity(DEFAULT_GRANULARITY[next]);
    }
  };

  const handleGranularityChange = (next: WmMovementGranularity | null) => {
    if (!next) return;
    setGranularity(next);
    setGranularityTouched(true);
  };

  return (
    <Card
      title="Commodity movement"
      description="Deposits vs withdrawals over time"
      className="h-full"
      actions={
        <PillTabs
          tabs={PERIOD_OPTIONS.map((o) => ({ key: o.value, label: o.label }))}
          active={period}
          onChange={handlePeriodChange}
          layoutId="wm-movement-period"
        />
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Select
          aria-label="Granularity"
          value={granularity}
          onChange={(v) =>
            handleGranularityChange(v as WmMovementGranularity | null)
          }
          data={GRANULARITY_OPTIONS}
          allowDeselect={false}
          size="sm"
          w={140}
        />
        <MultiSelect
          aria-label="Commodities"
          value={commodityIds}
          onChange={setCommodityIds}
          data={commodityOptions}
          placeholder={commodityIds.length === 0 ? "All commodities" : undefined}
          disabled={commoditiesQuery.isLoading}
          searchable
          clearable
          hidePickedOptions
          size="sm"
          className="min-w-[180px] max-w-[360px] flex-1"
        />
      </div>

      {isLoading ? (
        <div className="h-72 animate-pulse rounded-lg bg-gray-50" />
      ) : rows.length === 0 ? (
        <EmptyState
          compact
          title="No movement in this window"
          description="Adjust the period or commodity filter to see activity."
        />
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows}
              margin={{ top: 8, right: 8, bottom: 0, left: -8 }}
              barGap={3}
              barCategoryGap="22%"
            >
              <CartesianGrid stroke={GRID_INK} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: AXIS_INK, fontSize: 12 }}
                axisLine={{ stroke: GRID_INK }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: AXIS_INK, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={44}
              />
              <Tooltip
                cursor={{ fill: gray[50] }}
                contentStyle={{
                  borderRadius: 8,
                  border: `1px solid ${gray[200]}`,
                  boxShadow: "0 4px 12px rgba(21,26,23,0.08)",
                  fontSize: 12,
                }}
                labelStyle={{
                  color: gray[900],
                  fontWeight: 600,
                  marginBottom: 4,
                }}
                itemStyle={{ color: gray[700] }}
                labelFormatter={(_label, payload) => {
                  const row = payload?.[0]?.payload as
                    | { bucket: string }
                    | undefined;
                  return row
                    ? formatBucketLong(row.bucket, granularity)
                    : String(_label);
                }}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: 12, paddingTop: 10 }}
                formatter={(value) => (
                  <span className="text-gray-700">{value}</span>
                )}
              />
              <Bar
                name="Deposits"
                dataKey="deposits"
                fill={chartPalette[0]}
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
              />
              <Bar
                name="Withdrawals"
                dataKey="withdrawals"
                fill={chartPalette[1]}
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
};
