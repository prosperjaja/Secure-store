"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { motion } from "framer-motion";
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
import { Chart2 } from "iconsax-reactjs";

import {
  WmMovementBucket,
  WmMovementGranularity,
  WmMovementPeriod,
} from "../../api/types/wm";
import { useWmMovement } from "../../hooks/wm/use-wm-movement";
import { useWmCommodities } from "../../hooks/wm/use-wm-commodities";
import { EmptyState } from "../shared/empty-state";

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

interface PeriodChipsProps {
  value: WmMovementPeriod;
  onChange: (value: WmMovementPeriod) => void;
}

const PeriodChips = ({ value, onChange }: PeriodChipsProps) => (
  <div className="inline-flex items-center gap-0.5 rounded-xl p-1 bg-slate-100/80 border border-slate-200/60 w-fit">
    {PERIOD_OPTIONS.map((option) => {
      const active = value === option.value;
      return (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={clsx(
            "relative !text-[11px] font-semibold rounded-lg px-2.5 py-1 cursor-pointer transition-colors duration-200",
            active ? "text-white" : "text-[#475467] hover:text-[#0E1C43]"
          )}
        >
          {active && (
            <motion.span
              layoutId="wm-movement-period-pill"
              className="absolute inset-0 rounded-lg bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
              transition={{ type: "spring", stiffness: 400, damping: 32 }}
            />
          )}
          <span className="relative z-10">{option.label}</span>
        </button>
      );
    })}
  </div>
);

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
  const buckets = data?.data ?? [];

  const rows = useMemo(
    () =>
      buckets.map((b: WmMovementBucket) => ({
        bucket: b.bucket,
        label: formatBucketShort(b.bucket, granularity),
        deposits: b.deposits ?? 0,
        withdrawals: b.withdrawals ?? 0,
      })),
    [buckets, granularity]
  );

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
    <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.06)] p-5 h-full">
      {/* Header — title left, filters right; wraps cleanly on narrow widths */}
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#3850d9] to-[#7a4cff] shadow-[0_8px_18px_-8px_rgba(56,80,217,0.6)] ring-1 ring-inset ring-white/30 shrink-0">
              <Chart2 size={18} color="#fff" variant="Bold" />
            </span>
            <div className="flex flex-col min-w-0">
              <h3 className="text-sm font-semibold text-[#101828]">
                Commodity movement
              </h3>
              <p className="text-xs text-[#667085]">
                Deposits vs withdrawals over time
              </p>
            </div>
          </div>
          <PeriodChips value={period} onChange={handlePeriodChange} />
        </div>

        {/* Secondary controls — granularity + commodity scope */}
        <div className="flex items-center gap-2 flex-wrap">
          <Select
            value={granularity}
            onChange={(v) =>
              handleGranularityChange(v as WmMovementGranularity | null)
            }
            data={GRANULARITY_OPTIONS}
            allowDeselect={false}
            size="xs"
            classNames={{
              root: "w-[120px]",
              input:
                "!h-8 !text-xs !rounded-lg !border-[#E4E7EC] !bg-white !font-semibold !text-[#344054]",
            }}
          />
          <MultiSelect
            value={commodityIds}
            onChange={setCommodityIds}
            data={commodityOptions}
            placeholder={
              commodityIds.length === 0 ? "All commodities" : undefined
            }
            disabled={commoditiesQuery.isLoading}
            searchable
            clearable
            hidePickedOptions
            size="xs"
            classNames={{
              root: "flex-1 min-w-[180px] max-w-[360px]",
              input:
                "!min-h-8 !text-xs !rounded-lg !border-[#E4E7EC] !bg-white !font-medium",
              pill: "!bg-[#F4F3FF] !text-[#5925DC] !text-[11px] !font-semibold !rounded-full !px-2",
            }}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="h-72 rounded-xl bg-gray-50 animate-pulse" />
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
              margin={{ top: 8, right: 12, bottom: 0, left: -8 }}
              // Tight bar pairs per bucket, breathing room between buckets.
              barGap={3}
              barCategoryGap="22%"
            >
              <defs>
                {/* Vertical gradient on each series so the bars feel
                    elevated rather than flat slabs. */}
                <linearGradient
                  id="wm-deposits-bar"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#6366F1" stopOpacity={1} />
                  <stop offset="100%" stopColor="#4F46E5" stopOpacity={0.78} />
                </linearGradient>
                <linearGradient
                  id="wm-withdrawals-bar"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#FDB022" stopOpacity={1} />
                  <stop offset="100%" stopColor="#F79009" stopOpacity={0.85} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#EAECF0"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: "#667085", fontSize: 12 }}
                axisLine={{ stroke: "#EAECF0" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#667085", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={44}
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
                wrapperStyle={{ fontSize: 12, paddingTop: 10 }}
                formatter={(value) => (
                  <span className="text-[#344054] font-medium">{value}</span>
                )}
              />
              <Bar
                name="Deposits"
                dataKey="deposits"
                fill="url(#wm-deposits-bar)"
                radius={[6, 6, 0, 0]}
                maxBarSize={42}
              />
              <Bar
                name="Withdrawals"
                dataKey="withdrawals"
                fill="url(#wm-withdrawals-bar)"
                radius={[6, 6, 0, 0]}
                maxBarSize={42}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
