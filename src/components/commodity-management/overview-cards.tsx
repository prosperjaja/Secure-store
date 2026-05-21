"use client";

import { useEffect, useMemo, useState } from "react";
import { HoverCard } from "@mantine/core";
import {
  Weight,
  Box,
  BoxRemove,
  TrendUp,
  TrendDown,
} from "iconsax-reactjs";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";

import {
  WmCommodityStats,
  WmUnitQty,
  WmCommodityQty,
} from "@/src/api/types/wm";

const ROTATE_PAGE_SIZE = 2;
const ROTATE_INTERVAL_MS = 4000;

interface Props {
  stats?: WmCommodityStats;
  loading?: boolean;
}

/** Backend unit codes → display unit. */
const prettyUnit = (u?: string): string => {
  const k = (u ?? "").toUpperCase();
  switch (k) {
    case "METRIC_TON":
      return "MT";
    case "KILOGRAM":
      return "kg";
    case "GRAM":
      return "g";
    case "LITRE":
    case "LITER":
      return "L";
    case "BAG":
      return "bags";
    case "PIECE":
    case "PIECES":
      return "pcs";
    case "METRE":
    case "METER":
      return "m";
    default:
      return u ? u.toLowerCase().replace(/_/g, " ") : "";
  }
};

const fmtQty = (q?: number) =>
  typeof q === "number" ? q.toLocaleString() : "—";

const Counter = ({ target }: { target: number }) => {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (v) =>
    Math.round(v).toLocaleString()
  );
  useEffect(() => {
    const c = animate(count, target, {
      duration: 1.1,
      ease: [0.22, 1, 0.36, 1],
    });
    return c.stop;
  }, [target, count]);
  return <motion.span>{rounded}</motion.span>;
};

/**
 * Multi-unit value that fits the card. With ≤2 units we show them inline.
 * With more, we paginate 2 at a time and rotate every few seconds (paused
 * while the user is hovering the card so they can read).
 */
const RotatingUnits = ({
  byUnit,
  valueClass,
}: {
  byUnit: WmUnitQty[];
  valueClass: string;
}) => {
  const rows = byUnit.filter(
    (u) => typeof u.quantity === "number" && (u.quantity as number) > 0
  );

  const pages = useMemo(() => {
    const out: WmUnitQty[][] = [];
    for (let i = 0; i < rows.length; i += ROTATE_PAGE_SIZE)
      out.push(rows.slice(i, i + ROTATE_PAGE_SIZE));
    return out;
  }, [rows]);

  const [page, setPage] = useState(0);
  const [paused, setPaused] = useState(false);

  // Reset to the first page whenever the data shape changes.
  useEffect(() => {
    setPage(0);
  }, [rows.length]);

  useEffect(() => {
    if (pages.length <= 1 || paused) return;
    const id = window.setInterval(
      () => setPage((p) => (p + 1) % pages.length),
      ROTATE_INTERVAL_MS
    );
    return () => window.clearInterval(id);
  }, [pages.length, paused]);

  if (rows.length === 0) {
    return (
      <span className={`text-[2rem] leading-none font-extrabold ${valueClass}`}>
        —
      </span>
    );
  }

  const current = pages[page % pages.length] ?? rows.slice(0, ROTATE_PAGE_SIZE);
  const big = current.length === 1;

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="flex flex-col gap-1"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={page}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.25 }}
          className="flex items-baseline gap-x-2 gap-y-1 flex-wrap"
        >
          {current.map((u, i) => (
            <span
              key={`${u.unit}-${i}`}
              className="inline-flex items-baseline gap-1"
            >
              {i > 0 && (
                <span className="text-[#D0D5DD] text-xl font-light mr-1">
                  ·
                </span>
              )}
              <span
                className={`${
                  big ? "text-[2rem]" : "text-2xl"
                } leading-none font-extrabold tracking-tight tabular-nums ${valueClass}`}
              >
                <Counter target={u.quantity ?? 0} />
              </span>
              <span
                className={`${
                  big ? "text-sm" : "text-xs"
                } font-semibold text-[#667085]`}
              >
                {prettyUnit(u.unit)}
              </span>
            </span>
          ))}
        </motion.div>
      </AnimatePresence>
      {pages.length > 1 && (
        <div className="flex items-center gap-1 mt-0.5">
          {pages.map((_, i) => (
            <span
              key={i}
              className={`h-1 rounded-full transition-all ${
                i === page % pages.length
                  ? "w-3 bg-[#067647]"
                  : "w-1 bg-[#D0D5DD]"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const DeltaUnitChip = ({ deltas }: { deltas?: WmUnitQty[] }) => {
  const rows = (deltas ?? []).filter(
    (u) => typeof u.quantity === "number"
  );
  if (rows.length === 0)
    return (
      <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold bg-gray-100 text-gray-500">
        —
      </span>
    );
  const up = (rows[0].quantity ?? 0) >= 0;
  const Icon = up ? TrendUp : TrendDown;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${
        up ? "bg-[#ECFDF3] text-[#067647]" : "bg-[#FEF3F2] text-[#B42318]"
      }`}
    >
      <Icon
        size={13}
        color={up ? "#067647" : "#B42318"}
        variant="Bold"
      />
      <span className="tabular-nums">
        {rows
          .map(
            (u) =>
              `${(u.quantity ?? 0) >= 0 ? "+" : ""}${fmtQty(u.quantity)} ${prettyUnit(
                u.unit
              )}`
          )
          .join(" · ")}
      </span>
    </span>
  );
};

const DeltaChip = ({ delta }: { delta?: number }) => {
  if (typeof delta !== "number")
    return (
      <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold bg-gray-100 text-gray-500">
        —
      </span>
    );
  const up = delta >= 0;
  const Icon = up ? TrendUp : TrendDown;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${
        up ? "bg-[#ECFDF3] text-[#067647]" : "bg-[#FEF3F2] text-[#B42318]"
      }`}
    >
      <Icon size={13} color={up ? "#067647" : "#B42318"} variant="Bold" />
      {up ? "+" : ""}
      {delta.toLocaleString()}
    </span>
  );
};

const ByCommodityBreakdown = ({ rows }: { rows: WmCommodityQty[] }) => {
  if (!rows.length) return null;
  return (
    <div className="flex flex-col gap-2 min-w-[240px] max-w-[280px]">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold text-[#475467] uppercase tracking-[0.12em]">
          By commodity
        </span>
        <span className="text-[10px] font-semibold text-[#98A2B3] tabular-nums">
          {rows.length}
        </span>
      </div>
      <div className="flex flex-col gap-1.5 max-h-[260px] overflow-y-auto pr-1 -mr-1">
        {rows.map((r, i) => (
          <div
            key={r.commodityId ?? `${r.name}-${i}`}
            className="flex items-center justify-between gap-3 text-sm py-1"
          >
            <span className="text-[#475467] truncate">{r.name ?? "—"}</span>
            <span className="font-semibold text-[#101828] tabular-nums whitespace-nowrap">
              {fmtQty(r.quantity)} {prettyUnit(r.unit)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const CommodityOverviewCards = ({ stats, loading }: Props) => {
  const totalVolume = stats?.totalVolume;
  const byUnit: WmUnitQty[] =
    totalVolume?.byUnit && totalVolume.byUnit.length > 0
      ? totalVolume.byUnit
      : typeof stats?.totalVolumeMt === "number"
      ? [{ unit: "METRIC_TON", quantity: stats.totalVolumeMt }]
      : [];

  const totalDepositsValue =
    stats?.totalDeposits?.value ?? stats?.totalDeposit ?? 0;
  const totalWithdrawalsValue =
    stats?.totalWithdrawals?.value ?? stats?.totalWithdrawal ?? 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* TOTAL VOLUME — multi-unit, with per-commodity hover breakdown */}
      <HoverCard
        shadow="lg"
        radius="md"
        position="bottom-start"
        withinPortal
        disabled={
          loading || !totalVolume?.byCommodity?.length
        }
        transitionProps={{ transition: "pop", duration: 150 }}
      >
        <HoverCard.Target>
          <motion.div
            whileHover={{ y: -5 }}
            transition={{ type: "spring", stiffness: 300, damping: 22 }}
            className="relative bg-[radial-gradient(130%_130%_at_100%_0%,#ECFDF3_0%,#FFFFFF_60%)] rounded-2xl p-5 flex flex-col gap-4 border border-white/70 ring-1 ring-inset ring-black/[0.03] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_30px_-18px_rgba(16,24,40,0.18)] hover:shadow-[0_22px_44px_-20px_rgba(18,183,106,0.4)] transition-shadow duration-300 overflow-hidden group cursor-default"
          >
            <Weight
              size={120}
              color="#12B76A"
              variant="Bold"
              className="pointer-events-none absolute -right-5 -bottom-6 opacity-[0.06] group-hover:opacity-[0.1] transition-opacity duration-500"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-[#12B76A]/20 blur-3xl opacity-40 group-hover:opacity-80 transition-opacity duration-500"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
            />

            <div className="relative flex items-start justify-between">
              <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-[#12B76A] to-[#3CCB7F] shadow-[0_8px_18px_-8px_rgba(16,24,40,0.45)] ring-1 ring-inset ring-white/30">
                <Weight size={20} color="#fff" variant="Bold" />
              </span>
              <span className="text-[10px] font-bold text-[#475467] uppercase tracking-[0.12em] pt-1">
                TOTAL VOLUME
              </span>
            </div>

            <div className="relative flex flex-col gap-2 min-h-[44px]">
              {loading ? (
                <span className="inline-block h-9 w-32 rounded-lg bg-black/5 animate-pulse" />
              ) : (
                <RotatingUnits byUnit={byUnit} valueClass="text-[#067647]" />
              )}
              {!loading && (
                <div className="flex items-center gap-2 flex-wrap">
                  <DeltaUnitChip deltas={totalVolume?.deltaByUnit} />
                  <span className="text-xs text-[#667085]">
                    added last 2 months
                  </span>
                </div>
              )}
            </div>

            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-4 bottom-2 h-[3px] rounded-full bg-gradient-to-r from-[#12B76A] to-[#3CCB7F] opacity-60 group-hover:opacity-100 transition-opacity duration-300"
            />
          </motion.div>
        </HoverCard.Target>
        <HoverCard.Dropdown className="!p-4 !border !border-gray-100">
          <ByCommodityBreakdown rows={totalVolume?.byCommodity ?? []} />
        </HoverCard.Dropdown>
      </HoverCard>

      {/* TOTAL DEPOSIT */}
      <motion.div
        whileHover={{ y: -5 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        className="relative bg-[radial-gradient(130%_130%_at_100%_0%,#EEF2FF_0%,#FFFFFF_60%)] rounded-2xl p-5 flex flex-col gap-4 border border-white/70 ring-1 ring-inset ring-black/[0.03] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_30px_-18px_rgba(16,24,40,0.18)] hover:shadow-[0_22px_44px_-20px_rgba(56,80,217,0.4)] transition-shadow duration-300 overflow-hidden group"
      >
        <Box
          size={120}
          color="#3850d9"
          variant="Bold"
          className="pointer-events-none absolute -right-5 -bottom-6 opacity-[0.06] group-hover:opacity-[0.1] transition-opacity duration-500"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-[#3850d9]/20 blur-3xl opacity-40 group-hover:opacity-80 transition-opacity duration-500"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
        />

        <div className="relative flex items-start justify-between">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-[#3850d9] to-[#7a4cff] shadow-[0_8px_18px_-8px_rgba(16,24,40,0.45)] ring-1 ring-inset ring-white/30">
            <Box size={20} color="#fff" variant="Bold" />
          </span>
          <span className="text-[10px] font-bold text-[#475467] uppercase tracking-[0.12em] pt-1">
            TOTAL DEPOSITS
          </span>
        </div>

        <div className="relative flex flex-col gap-2 min-h-[44px]">
          {loading ? (
            <span className="inline-block h-9 w-20 rounded-lg bg-black/5 animate-pulse" />
          ) : (
            <h3 className="text-[2rem] leading-none font-extrabold tracking-tight tabular-nums text-[#1e2b8a]">
              <Counter target={totalDepositsValue} />
            </h3>
          )}
          {!loading && (
            <div className="flex items-center gap-2">
              <DeltaChip delta={stats?.totalDeposits?.deltaLast2Months} />
              <span className="text-xs text-[#667085]">
                deposits last 2 months
              </span>
            </div>
          )}
        </div>

        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-4 bottom-2 h-[3px] rounded-full bg-gradient-to-r from-[#3850d9] to-[#7a4cff] opacity-60 group-hover:opacity-100 transition-opacity duration-300"
        />
      </motion.div>

      {/* TOTAL WITHDRAWAL REQUESTS — count, not volume */}
      <motion.div
        whileHover={{ y: -5 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        className="relative bg-[radial-gradient(130%_130%_at_100%_0%,#FEF3F2_0%,#FFFFFF_60%)] rounded-2xl p-5 flex flex-col gap-4 border border-white/70 ring-1 ring-inset ring-black/[0.03] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_30px_-18px_rgba(16,24,40,0.18)] hover:shadow-[0_22px_44px_-20px_rgba(240,68,56,0.4)] transition-shadow duration-300 overflow-hidden group"
      >
        <BoxRemove
          size={120}
          color="#F04438"
          variant="Bold"
          className="pointer-events-none absolute -right-5 -bottom-6 opacity-[0.06] group-hover:opacity-[0.1] transition-opacity duration-500"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-[#F04438]/20 blur-3xl opacity-40 group-hover:opacity-80 transition-opacity duration-500"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
        />

        <div className="relative flex items-start justify-between">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-[#F04438] to-[#FB6C5F] shadow-[0_8px_18px_-8px_rgba(16,24,40,0.45)] ring-1 ring-inset ring-white/30">
            <BoxRemove size={20} color="#fff" variant="Bold" />
          </span>
          <span className="text-[10px] font-bold text-[#475467] uppercase tracking-[0.12em] pt-1">
            WITHDRAWAL REQUESTS
          </span>
        </div>

        <div className="relative flex flex-col gap-2 min-h-[44px]">
          {loading ? (
            <span className="inline-block h-9 w-20 rounded-lg bg-black/5 animate-pulse" />
          ) : (
            <div className="flex items-baseline gap-1.5">
              <h3 className="text-[2rem] leading-none font-extrabold tracking-tight tabular-nums text-[#B42318]">
                <Counter target={totalWithdrawalsValue} />
              </h3>
              <span className="text-sm font-medium text-[#667085]">
                requests
              </span>
            </div>
          )}
          {!loading && (
            <div className="flex items-center gap-2">
              <DeltaChip
                delta={stats?.totalWithdrawals?.deltaLast2Months}
              />
              <span className="text-xs text-[#667085]">
                requests last 2 months
              </span>
            </div>
          )}
        </div>

        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-4 bottom-2 h-[3px] rounded-full bg-gradient-to-r from-[#F04438] to-[#FB6C5F] opacity-60 group-hover:opacity-100 transition-opacity duration-300"
        />
      </motion.div>
    </div>
  );
};
