"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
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
import { Calendar, TrendUp } from "iconsax-reactjs";

import { useTenantAdminDashboard } from "../../hooks/dashboard/use-tenant-admin-dashboard";
import { EmptyState } from "../shared/empty-state";

type RangeKey = "all" | "6m" | "3m" | "1m";
type ViewKey = "activity" | "volume";

const RANGES: { key: RangeKey; label: string }[] = [
  { key: "1m", label: "1M" },
  { key: "3m", label: "3M" },
  { key: "6m", label: "6M" },
  { key: "all", label: "All" },
];

// Brand-friendly per-commodity palette. Loops at index N — production
// dashboards rarely exceed 6 commodities at once.
const COMMODITY_COLORS = [
  "#4F46E5",
  "#F79009",
  "#12B76A",
  "#0891B2",
  "#B54708",
  "#7a4cff",
];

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
      return d.toLocaleDateString(undefined, {
        month: "short",
        year: "2-digit",
      });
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

const prettyUnit = (u?: string | null): string => {
  if (!u) return "";
  const map: Record<string, string> = {
    METRIC_TON: "MT",
    BAG: "bags",
    KILOGRAM: "kg",
    LITRE: "L",
  };
  return map[u] ?? u.toLowerCase();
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
    const series = dashboard.data?.commodityMovement ?? [];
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
            unit: prettyUnit(c.unit) || "qty",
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] p-4 flex flex-col gap-3"
    >
      <header className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#EEF2FF] to-[#E0E7FF] text-[#4F46E5] ring-1 ring-inset ring-[#C7D2FE]">
            <TrendUp size={18} color="currentColor" variant="Bold" />
          </span>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-base font-bold tracking-tight text-[#101828]">
              Movement Activity
            </h2>
            <p className="text-[11px] text-[#667085]">
              {view === "activity" ? (
                <>
                  Transaction counts per period —{" "}
                  <span
                    className={`font-semibold tabular-nums ${
                      net >= 0 ? "text-[#067647]" : "text-[#B42318]"
                    }`}
                  >
                    {net >= 0 ? "+" : ""}
                    {net.toLocaleString()} net
                  </span>
                </>
              ) : (
                <>Per-commodity quantity, units preserved</>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* View toggle — Activity (counts, dimension-free) vs Volume
              (per-commodity quantity, units preserved). */}
          <div className="inline-flex items-center gap-1 rounded-lg border border-gray-100 bg-[#FBFAFF] p-0.5">
            {(
              [
                { key: "activity", label: "Activity" },
                { key: "volume", label: "Volume" },
              ] as { key: ViewKey; label: string }[]
            ).map((v) => (
              <button
                key={v.key}
                type="button"
                onClick={() => setView(v.key)}
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  view === v.key
                    ? "bg-white text-[#3850d9] shadow-[0_1px_2px_rgba(16,24,40,0.06)]"
                    : "text-[#667085] hover:text-[#101828]"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
          <div className="inline-flex items-center gap-1 rounded-lg border border-gray-100 bg-[#FBFAFF] p-0.5">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRange(r.key)}
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  range === r.key
                    ? "bg-white text-[#3850d9] shadow-[0_1px_2px_rgba(16,24,40,0.06)]"
                    : "text-[#667085] hover:text-[#101828]"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </header>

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

      {/* Footer summary — Activity shows transaction counts; Volume shows
          per-commodity totals with their honest units. */}
      {!dashboard.isLoading && view === "activity" && hasActivity && (
        <div className="flex items-center gap-4 flex-wrap text-[11px] text-[#475467]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#4F46E5]" />
            <span className="font-semibold text-[#101828] tabular-nums">
              {activityTotals.deposits.toLocaleString()}
            </span>{" "}
            deposit transactions
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F79009]" />
            <span className="font-semibold text-[#101828] tabular-nums">
              {activityTotals.withdrawals.toLocaleString()}
            </span>{" "}
            withdrawal transactions
          </span>
        </div>
      )}
      {!dashboard.isLoading && view === "volume" && hasVolume && (
        <div className="flex items-center gap-x-4 gap-y-1 flex-wrap text-[11px] text-[#475467]">
          {volume.totals.map((t) => (
            <span
              key={t.id}
              className="inline-flex items-center gap-1.5"
              title={`Net ${(t.deposits - t.withdrawals).toLocaleString()} ${
                t.unit
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: t.color }}
              />
              <span className="font-semibold text-[#101828]">{t.name}</span>
              <span className="tabular-nums">
                {t.deposits.toLocaleString()} in /{" "}
                {t.withdrawals.toLocaleString()} out
              </span>
              <span className="text-[#667085]">{t.unit}</span>
            </span>
          ))}
        </div>
      )}
    </motion.div>
  );
};

/* ──────────────────────────────────────────────────────────────────────
 * Activity view — single chart, deposit vs withdrawal counts
 * ────────────────────────────────────────────────────────────────────── */

const ActivityChart = ({
  rows,
}: {
  rows: { bucket: string; depositCount: number; withdrawalCount: number }[];
}) => (
  <div className="h-[240px] w-full">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={rows}
        margin={{ top: 8, right: 12, bottom: 0, left: -8 }}
        barGap={3}
        barCategoryGap="22%"
      >
        <defs>
          <linearGradient id="ta-act-deposit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366F1" stopOpacity={1} />
            <stop offset="100%" stopColor="#4F46E5" stopOpacity={0.78} />
          </linearGradient>
          <linearGradient id="ta-act-withdrawal" x1="0" y1="0" x2="0" y2="1">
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
          dataKey="bucket"
          tick={{ fill: "#667085", fontSize: 12 }}
          axisLine={{ stroke: "#EAECF0" }}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: "#667085", fontSize: 12 }}
          axisLine={false}
          tickLine={false}
          width={44}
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
        <Legend
          iconType="circle"
          wrapperStyle={{ fontSize: 12, paddingTop: 10 }}
          formatter={(value) => (
            <span className="text-[#344054] font-medium">{value}</span>
          )}
        />
        <Bar
          name="Deposit transactions"
          dataKey="depositCount"
          fill="url(#ta-act-deposit)"
          radius={[6, 6, 0, 0]}
          maxBarSize={42}
        />
        <Bar
          name="Withdrawal transactions"
          dataKey="withdrawalCount"
          fill="url(#ta-act-withdrawal)"
          radius={[6, 6, 0, 0]}
          maxBarSize={42}
        />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

/* ──────────────────────────────────────────────────────────────────────
 * Volume view — split into two mirrored charts (deposits / withdrawals),
 * each rendering one stacked bar per commodity. Commodities keep their
 * own unit in the legend so "Maize (KG)" and "Rice (MT)" stand alongside
 * each other without dimensional conflation.
 *
 * We deliberately don't try to plot deposits + withdrawals as adjacent
 * groups per commodity per bucket — recharts handles it, but the bar
 * pack gets unreadable past 2-3 commodities. Two charts side-by-side
 * scales much further.
 * ────────────────────────────────────────────────────────────────────── */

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
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <CommodityVolumeChart
      title="Deposits"
      rows={depositRows}
      commodities={commodities}
      gradientPrefix="ta-vol-dep"
    />
    <CommodityVolumeChart
      title="Withdrawals"
      rows={withdrawalRows}
      commodities={commodities}
      gradientPrefix="ta-vol-wth"
    />
  </div>
);

const CommodityVolumeChart = ({
  title,
  rows,
  commodities,
  gradientPrefix,
}: {
  title: string;
  rows: Record<string, string | number>[];
  commodities: {
    id: string;
    key: string;
    label: string;
    color: string;
  }[];
  gradientPrefix: string;
}) => (
  <div className="flex flex-col gap-1.5">
    <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#667085]">
      {title}
    </span>
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={rows}
          margin={{ top: 4, right: 8, bottom: 0, left: -12 }}
          barCategoryGap="22%"
        >
          <defs>
            {commodities.map((c, i) => (
              <linearGradient
                key={c.key}
                id={`${gradientPrefix}-${i}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={c.color} stopOpacity={1} />
                <stop offset="100%" stopColor={c.color} stopOpacity={0.78} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#EAECF0"
            vertical={false}
          />
          <XAxis
            dataKey="bucket"
            tick={{ fill: "#667085", fontSize: 11 }}
            axisLine={{ stroke: "#EAECF0" }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "#667085", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={40}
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
          {commodities.map((c, i) => (
            <Bar
              key={c.key}
              name={c.label}
              dataKey={c.key}
              stackId="commodity"
              fill={`url(#${gradientPrefix}-${i})`}
              radius={i === commodities.length - 1 ? [6, 6, 0, 0] : 0}
              maxBarSize={42}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  </div>
);

const EmptyForChart = ({ message }: { message: string }) => (
  <div className="h-[240px] flex items-center justify-center">
    <EmptyState
      compact
      title="No movement data yet"
      description={message}
      icon={<Calendar size={20} color="#5925DC" variant="Bold" />}
    />
  </div>
);
