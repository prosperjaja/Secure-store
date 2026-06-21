"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Skeleton } from "@mantine/core";
import { Box1 } from "iconsax-reactjs";

import { useTenantAdminDashboard } from "../../hooks/dashboard/use-tenant-admin-dashboard";
import { EmptyState } from "../shared/empty-state";

/**
 * Storage Distribution — top-N commodities by volume, horizontal bars.
 *
 * The BE ships `storageDistribution` as a flat array `{ commodity, unit,
 * quantity }[]` (legacy `volumeMt` is folded in as the fallback). We group
 * by commodity, sum across units (mostly there's one unit per row), then
 * sort descending. The bars are coloured from a brand-warm palette so
 * adjacent bars are distinguishable and the order stays consistent
 * (same hash → same colour).
 *
 * Top-5 cap keeps the card readable; anything beyond is collapsed into a
 * "Others" row with the remainder. The cap also bounds the chart's
 * height so it lines up with the receipt-status donut next to it.
 */

const COLORS = [
  "#4A3AFF",
  "#7a4cff",
  "#3850d9",
  "#0E7490",
  "#0891B2",
  "#475467",
];

const TOP_N = 5;

const prettyUnit = (u?: string | null) => {
  if (!u) return "";
  const map: Record<string, string> = {
    METRIC_TON: "MT",
    BAG: "bags",
    KILOGRAM: "kg",
  };
  return map[u] ?? u.toLowerCase();
};

export const StorageDistributionCard = () => {
  const dashboard = useTenantAdminDashboard();

  const rows = useMemo(() => {
    const raw = dashboard.data?.storageDistribution ?? [];
    // Group by commodity — collapse multiple units into a single label
    // showing the dominant unit + quantity. Production data usually has
    // one unit per commodity, but we tolerate the alternative.
    const byCommodity = new Map<
      string,
      { name: string; unit: string; quantity: number }
    >();
    for (const row of raw) {
      const name = row.commodity ?? "—";
      const unit = row.unit ?? "METRIC_TON";
      const quantity =
        typeof row.quantity === "number"
          ? row.quantity
          : typeof row.volumeMt === "number"
          ? row.volumeMt
          : 0;
      const existing = byCommodity.get(name);
      if (existing) {
        existing.quantity += quantity;
      } else {
        byCommodity.set(name, { name, unit, quantity });
      }
    }
    return Array.from(byCommodity.values())
      .sort((a, b) => b.quantity - a.quantity)
      .filter((r) => r.quantity > 0);
  }, [dashboard.data?.storageDistribution]);

  const displayed = useMemo(() => {
    if (rows.length <= TOP_N) return rows;
    const top = rows.slice(0, TOP_N);
    const rest = rows.slice(TOP_N);
    const otherQty = rest.reduce((acc, r) => acc + r.quantity, 0);
    return [
      ...top,
      { name: `Others (${rest.length})`, unit: top[0]?.unit ?? "", quantity: otherQty },
    ];
  }, [rows]);

  const max = displayed[0]?.quantity ?? 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] p-4 flex flex-col gap-3 h-full"
    >
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#FFF7ED] to-[#FEDF89] text-[#B54708] ring-1 ring-inset ring-[#FEDF89]">
            <Box1 size={18} color="currentColor" variant="Bold" />
          </span>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-base font-bold tracking-tight text-[#101828]">
              Storage Distribution
            </h2>
            <p className="text-[11px] text-[#667085]">
              Top {TOP_N} commodities by volume
            </p>
          </div>
        </div>
      </header>

      {dashboard.isLoading ? (
        <div className="flex flex-col gap-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} height={36} radius="md" />
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <EmptyState
            compact
            title="Nothing in storage yet"
            description="Once deposits are recorded, the volume split appears here."
            icon={<Box1 size={20} color="#5925DC" variant="Bold" />}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {displayed.map((r, idx) => {
            const pct = max > 0 ? Math.max(2, (r.quantity / max) * 100) : 0;
            const color = COLORS[idx % COLORS.length];
            return (
              <div key={r.name} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[12px] font-semibold text-[#101828] truncate">
                    {r.name}
                  </span>
                  <span className="text-[11px] font-semibold text-[#475467] tabular-nums shrink-0">
                    {r.quantity.toLocaleString()}{" "}
                    <span className="text-[10px] text-[#667085] font-medium">
                      {prettyUnit(r.unit)}
                    </span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#F2F4F7] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{
                      duration: 0.55,
                      ease: [0.22, 1, 0.36, 1],
                      delay: idx * 0.04,
                    }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};
