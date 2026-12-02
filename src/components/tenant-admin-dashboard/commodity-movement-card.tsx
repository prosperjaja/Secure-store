"use client";

import { useMemo, useState } from "react";
import { bucketKeys, fillBuckets } from "../../lib/series";
import { Skeleton } from "@mantine/core";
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

import { useTenantAdminDashboard } from "../../hooks/dashboard/use-tenant-admin-dashboard";
import { formatQty, formatUnit } from "../../lib/format";
import { AXIS_INK, ChartEmpty, GRID_INK } from "../shared/analytics-ui";
import { PillTabs } from "../shared/collateral-ui";
import { Card } from "../ui/page";
import { brand, chartPalette, gray } from "../ui/tokens";
import { Calendar } from "iconsax-reactjs";

type RangeKey = "all" | "6m" | "3m" | "1m";
type ViewKey = "activity" | "volume";

const RANGES: { key: RangeKey; label: string }[] = [
  { key: "1m", label: "1M" },
  { key: "3m", label: "3M" },
  { key: "6m", label: "6M" },
  { key: "all", label: "All" },
];

// Fixed categorical order; a 7th commodity reuses slot 1 (rare in practice).
const COMMODITY_COLORS = chartPalette;

const DEPOSIT_COLOR = chartPalette[0];
const WITHDRAWAL_COLOR = chartPalette[1];

const TOOLTIP_PROPS = {
  cursor: { fill: gray[100], fillOpacity: 0.6 },
  contentStyle: {
    borderRadius: 10,
    border: `1px solid ${gray[200]}`,
    boxShadow: "0 4px 12px -4px rgba(21,26,23,0.12)",
    fontSize: 12,
  },
  labelStyle: { color: gray[900], fontWeight: 600, marginBottom: 4 },
  itemStyle: { color: gray[700] },
};

/**
 * Friendly bucket label. The BE ships `month` strings in tolerant shapes
 * — sometimes "2026-05", sometimes ISO timestamps. Try each, fall back
 * to the raw string so we never render `undefined`.
 */
const formatBucket = (raw?: string | null): string => {
  if (!raw) return "";
  const ym = /^(\d{4})-(\d{1,2})$/.exec(raw);
  if (ym) {
    const [, y, m] = ym;
    const d = new Date(Number(y), Number(m) - 1, 1);
    if (!Number.isNaN(d.getTime())) {
      // "Jun 26" reads as a day; show the year only at January.
      const mon = d.toLocaleDateString("en-GB", { month: "short" });
      return d.getMonth() === 0 ? `${mon} '${y.slice(2)}` : mon;
    }
  }
  const asDate = new Date(raw);
  if (!Number.isNaN(asDate.getTime())) {
    return asDate.toLocaleDateString(undefined, {
      month: "short",
      year: "2-digit",
    });
  }
  return raw;
};

/** `YYYY-MM` for any tolerated month shape (key used for gap filling). */
const monthKey = (raw?: string | null): string | undefined => {
  if (!raw) return undefined;
  if (/^\d{4}-\d{2}$/.test(raw)) return raw;
  const d = new Date(raw);
  return Number.isNaN(d.getTime())
    ? raw
    : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

/** A clean key for recharts dataKey lookups — alphanumeric only. */
const slug = (s: string) =>
  s.replace(/[^a-zA-Z0-9]/g, "_").replace(/_+/g, "_");

export const CommodityMovementCard = () => {
  const dashboard = useTenantAdminDashboard();
  const [range, setRange] = useState<RangeKey>("6m");
  // Default to Activity (counts) — the only dimension-honest view across
  // mixed commodity units. Volume requires per-commodity series.
  const [view, setView] = useState<ViewKey>("activity");

  // Trim the trailing window client-side. BE doesn't accept a range
  // param on the dashboard summary endpoint.
  const buckets = useMemo(() => {
    const raw = dashboard.data?.commodityMovement ?? [];
    // Normalise keys to YYYY-MM and zero-fill up to this month: the
    // backend only sends months that had movement.
    const norm = raw.map((b) => ({ ...b, month: monthKey(b.month) }));
    const earliest = norm.find((b) => b.month)?.month;
    const keys = earliest
      ? bucketKeys(new Date(`${earliest}-01T00:00:00`), new Date(), "month")
      : [];
    const series = fillBuckets(norm, (b) => b.month ?? "", keys, (month) => ({
      month,
    }));
    if (range === "all") return series;
    const take = range === "6m" ? 6 : range === "3m" ? 3 : 1;
    return series.slice(-take);
  }, [dashboard.data?.commodityMovement, range]);

  // ── Activity (counts) — one row per bucket, two series.
  const activityRows = useMemo(
    () =>
      buckets.map((b) => ({
        bucket: formatBucket(b.month),
        depositCount:
          typeof b.depositCount === "number" ? b.depositCount : 0,
        withdrawalCount:
          typeof b.withdrawalCount === "number" ? b.withdrawalCount : 0,
      })),
    [buckets]
  );
  const activityTotals = activityRows.reduce(
    (acc, r) => {
      acc.deposits += r.depositCount;
      acc.withdrawals += r.withdrawalCount;
      return acc;
    },
    { deposits: 0, withdrawals: 0 }
  );

  // ── Volume by commodity — discover commodity universe across buckets,
  // then build one dataKey per commodity. Each bucket contributes
  // `deposits` (qty) per commodity. We keep the unit alongside so the
  // legend can read "Maize (KG)" instead of bare names.
  const volume = useMemo(() => {
    // commodityId → { name, unit }
    const meta = new Map<string, { name: string; unit: string }>();
    for (const b of buckets) {
      for (const c of b.byCommodity ?? []) {
        const id = c.commodityId ?? c.name ?? "";
        if (!id) continue;
        if (!meta.has(id)) {
          meta.set(id, {
            name: c.name ?? id,
            unit: formatUnit(c.unit) || "qty",
          });
        }
      }
    }
    const commodities = Array.from(meta.entries()).map(([id, m], i) => ({
      id,
      key: slug(id),
      label: `${m.name} (${m.unit})`,
      name: m.name,
      unit: m.unit,
      color: COMMODITY_COLORS[i % COMMODITY_COLORS.length],
    }));

    // Per-bucket row: bucket label + one numeric column per commodity
    // holding the deposit quantity. (Withdrawals get their own pass
    // below — recharts can't natively split two stacked series per
    // commodity in the same group without overlap, so we render two
    // mirrored charts: one for deposits, one for withdrawals.)
    const depositRows = buckets.map((b) => {
      const row: Record<string, string | number> = {
        bucket: formatBucket(b.month),
      };
      for (const c of b.byCommodity ?? []) {
        const id = c.commodityId ?? c.name ?? "";
        if (!id) continue;
        row[slug(id)] = typeof c.deposits === "number" ? c.deposits : 0;
      }
      // Fill missing commodities with 0 so the bar group stays aligned.
      for (const c of commodities) {
        if (!(c.key in row)) row[c.key] = 0;
      }
      return row;
    });
    const withdrawalRows = buckets.map((b) => {
      const row: Record<string, string | number> = {
        bucket: formatBucket(b.month),
      };
      for (const c of b.byCommodity ?? []) {
        const id = c.commodityId ?? c.name ?? "";
        if (!id) continue;
        row[slug(id)] =
          typeof c.withdrawals === "number" ? c.withdrawals : 0;
      }
      for (const c of commodities) {
        if (!(c.key in row)) row[c.key] = 0;
      }
      return row;
    });

    // Per-commodity totals across the visible window — feeds the footer
    // chips so the user sees the dimension-honest totals per commodity.
    const totals = commodities.map((c) => {
      const dep = depositRows.reduce(
        (a, r) => a + (Number(r[c.key]) || 0),
        0
      );
      const wth = withdrawalRows.reduce(
        (a, r) => a + (Number(r[c.key]) || 0),
        0
      );
      return { ...c, deposits: dep, withdrawals: wth };
    });

    return { commodities, depositRows, withdrawalRows, totals };
  }, [buckets]);

  const hasActivity = activityRows.some(
    (r) => r.depositCount > 0 || r.withdrawalCount > 0
  );
  const hasVolume = volume.commodities.length > 0;
  const net = activityTotals.deposits - activityTotals.withdrawals;

  const toggles = (
    <>
      <PillTabs
        layoutId="ta-movement-view"
        tabs={[
          { key: "activity" as ViewKey, label: "Activity" },
          { key: "volume" as ViewKey, label: "Volume" },
        ]}
        active={view}
        onChange={setView}
      />
      <PillTabs
        layoutId="ta-movement-range"
        tabs={RANGES}
        active={range}
        onChange={setRange}
      />
    </>
  );

  return (
    <Card
      title="Commodity movement"
      description={
        view === "activity" ? (
          <>
            Deposit and withdrawal transactions per month ·{" "}
            <span className="font-medium text-gray-700 tabular-nums">
              {net >= 0 ? "+" : "−"}
              {Math.abs(net).toLocaleString()} net
            </span>
          </>
        ) : (
          "Quantity per commodity, each in its own unit"
        )
      }
      actions={toggles}
      bodyClassName="flex flex-col gap-4"
    >
      {dashboard.isLoading ? (
        <Skeleton height={240} radius="md" />
      ) : view === "activity" ? (
        !hasActivity ? (
          <EmptyForChart message="No transactions in this window." />
        ) : (
          <ActivityChart rows={activityRows} />
        )
      ) : !hasVolume ? (
        <EmptyForChart message="No per-commodity volume in this window." />
      ) : (
        <VolumeCharts
          depositRows={volume.depositRows}
          withdrawalRows={volume.withdrawalRows}
          commodities={volume.commodities}
        />
      )}

      {!dashboard.isLoading && view === "activity" && hasActivity && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-gray-500">
          <span>
            <span className="font-medium text-gray-900 tabular-nums">
              {activityTotals.deposits.toLocaleString()}
            </span>{" "}
            deposits
          </span>
          <span>
            <span className="font-medium text-gray-900 tabular-nums">
              {activityTotals.withdrawals.toLocaleString()}
            </span>{" "}
            withdrawals
          </span>
        </div>
      )}
      {!dashboard.isLoading && view === "volume" && hasVolume && (
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-sm text-gray-500">
          {volume.totals.map((t) => (
            <li
              key={t.id}
              className="inline-flex items-center gap-1.5"
              title={`Net ${formatQty(t.deposits - t.withdrawals)} ${t.unit}`}
            >
              <span
                aria-hidden
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: t.color }}
              />
              <span className="font-medium text-gray-900">{t.name}</span>
              <span className="tabular-nums">
                {formatQty(t.deposits)} in / {formatQty(t.withdrawals)} out{" "}
                {t.unit}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
};

/* ──────────────────────────────────────────────────────────────────────
 * Activity view — single chart, deposit vs withdrawal counts
 * ────────────────────────────────────────────────────────────────────── */

const axisTick = { fill: AXIS_INK, fontSize: 12 };

const ActivityChart = ({
  rows,
}: {
  rows: { bucket: string; depositCount: number; withdrawalCount: number }[];
}) => (
  <div className="h-[260px] w-full">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={rows}
        margin={{ top: 8, right: 8, bottom: 0, left: -8 }}
        barGap={3}
        barCategoryGap="22%"
      >
        <CartesianGrid stroke={GRID_INK} vertical={false} />
        <XAxis
          dataKey="bucket"
          tick={axisTick}
          axisLine={{ stroke: GRID_INK }}
          tickLine={false}
        />
        <YAxis
          tick={axisTick}
          axisLine={false}
          tickLine={false}
          width={44}
          allowDecimals={false}
        />
        <Tooltip {...TOOLTIP_PROPS} />
        <Legend
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: 12, paddingTop: 10, color: gray[600] }}
        />
        <Bar
          name="Deposits"
          dataKey="depositCount"
          fill={DEPOSIT_COLOR}
          radius={[4, 4, 0, 0]}
          maxBarSize={36}
        />
        <Bar
          name="Withdrawals"
          dataKey="withdrawalCount"
          fill={WITHDRAWAL_COLOR}
          radius={[4, 4, 0, 0]}
          maxBarSize={36}
        />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

/* Volume view — two charts (deposits / withdrawals), one stacked bar per
 * commodity. Commodities keep their own unit in the legend. */

const VolumeCharts = ({
  depositRows,
  withdrawalRows,
  commodities,
}: {
  depositRows: Record<string, string | number>[];
  withdrawalRows: Record<string, string | number>[];
  commodities: {
    id: string;
    key: string;
    label: string;
    color: string;
  }[];
}) => (
  <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
    <CommodityVolumeChart
      title="Deposits"
      rows={depositRows}
      commodities={commodities}
    />
    <CommodityVolumeChart
      title="Withdrawals"
      rows={withdrawalRows}
      commodities={commodities}
    />
  </div>
);

const CommodityVolumeChart = ({
  title,
  rows,
  commodities,
}: {
  title: string;
  rows: Record<string, string | number>[];
  commodities: {
    id: string;
    key: string;
    label: string;
    color: string;
  }[];
}) => (
  <div className="flex min-w-0 flex-col gap-2">
    <span className="text-sm font-medium text-gray-700">{title}</span>
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={rows}
          margin={{ top: 4, right: 8, bottom: 0, left: -12 }}
          barCategoryGap="22%"
        >
          <CartesianGrid stroke={GRID_INK} vertical={false} />
          <XAxis
            dataKey="bucket"
            tick={{ ...axisTick, fontSize: 11 }}
            axisLine={{ stroke: GRID_INK }}
            tickLine={false}
          />
          <YAxis
            tick={{ ...axisTick, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <Tooltip {...TOOLTIP_PROPS} />
          {commodities.map((c, i) => (
            <Bar
              key={c.key}
              name={c.label}
              dataKey={c.key}
              stackId="commodity"
              fill={c.color}
              radius={i === commodities.length - 1 ? [4, 4, 0, 0] : 0}
              maxBarSize={36}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  </div>
);

const EmptyForChart = ({ message }: { message: string }) => (
  <ChartEmpty
    height={240}
    icon={<Calendar size={20} color={brand[700]} />}
    title="No movement yet"
    description={message}
  />
);
