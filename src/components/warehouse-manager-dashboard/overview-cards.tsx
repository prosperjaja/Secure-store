"use client";

import { useEffect, useMemo, useState } from "react";
import { HoverCard } from "@mantine/core";
import {
  People,
  Box1,
  BoxAdd,
  Maximize,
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
  WmCommodityQty,
  WmDashboard,
  WmUnitQty,
} from "../../api/types/wm";

const ROTATE_PAGE_SIZE = 2;
const ROTATE_INTERVAL_MS = 4000;

interface Props {
  cards?: WmDashboard["cards"];
  loading?: boolean;
}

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
  const rounded = useTransform(count, (v) => {
    const isInt = Number.isInteger(target);
    return (isInt ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString(
      undefined,
      isInt ? undefined : { maximumFractionDigits: 1 }
    );
  });

  useEffect(() => {
    const controls = animate(count, target, {
      duration: 1.1,
      ease: [0.22, 1, 0.36, 1],
    });
    return controls.stop;
  }, [target, count]);

  return <motion.span>{rounded}</motion.span>;
};

type ScalarItem = {
  kind: "scalar";
  title: string;
  value: number;
  delta?: number;
  noun: string;
  unit: string;
  icon: typeof People;
  iconGrad: string;
  cardTint: string;
  hoverShadow: string;
  glow: string;
  accent: string;
  valueClass: string;
  watermark: string;
};

type VolumeItem = {
  kind: "volume";
  title: string;
  byUnit: WmUnitQty[];
  deltaByUnit?: WmUnitQty[];
  byCommodity?: WmCommodityQty[];
  noun: string;
  icon: typeof Box1;
  iconGrad: string;
  cardTint: string;
  hoverShadow: string;
  glow: string;
  accent: string;
  valueClass: string;
  watermark: string;
};

type Item = ScalarItem | VolumeItem;

const ScalarDelta = ({ delta }: { delta?: number }) => {
  const has = typeof delta === "number";
  const up = (delta ?? 0) >= 0;
  const Icon = up ? TrendUp : TrendDown;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${
        !has
          ? "bg-gray-100 text-gray-500"
          : up
          ? "bg-[#ECFDF3] text-[#067647]"
          : "bg-[#FEF3F2] text-[#B42318]"
      }`}
    >
      {has && <Icon size={13} color={up ? "#067647" : "#B42318"} variant="Bold" />}
      {has ? `${up ? "+" : ""}${(delta as number).toLocaleString()}` : "—"}
    </span>
  );
};

const UnitDelta = ({ deltas }: { deltas?: WmUnitQty[] }) => {
  const rows = (deltas ?? []).filter((u) => typeof u.quantity === "number");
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
      <Icon size={13} color={up ? "#067647" : "#B42318"} variant="Bold" />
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

/**
 * Multi-unit value that fits the card. With ≤2 units we show them inline.
 * With more, we paginate 2 at a time and rotate every few seconds (paused
 * while the user is hovering so they can read).
 */
const RotatingUnits = ({
  byUnit,
  valueClass,
  dotClass,
}: {
  byUnit: WmUnitQty[];
  valueClass: string;
  dotClass: string;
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
      <h3 className={`text-[2rem] leading-none font-extrabold ${valueClass}`}>
        —
      </h3>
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
                  ? `w-3 ${dotClass}`
                  : "w-1 bg-[#D0D5DD]"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const OverviewCards = ({ cards, loading }: Props) => {
  // The volume card now carries a per-unit breakdown; legacy `totalCommodityMt`
  // is treated as a single METRIC_TON row for back-compat.
  const totalCommodity = cards?.totalCommodity;
  const commodityByUnit: WmUnitQty[] =
    totalCommodity?.byUnit && totalCommodity.byUnit.length > 0
      ? totalCommodity.byUnit
      : typeof cards?.totalCommodityMt?.value === "number"
      ? [{ unit: "METRIC_TON", quantity: cards.totalCommodityMt.value }]
      : [];
  const commodityDeltaByUnit: WmUnitQty[] | undefined =
    totalCommodity?.deltaByUnit ??
    (typeof cards?.totalCommodityMt?.deltaLast2Months === "number"
      ? [
          {
            unit: "METRIC_TON",
            quantity: cards.totalCommodityMt.deltaLast2Months,
          },
        ]
      : undefined);

  const items: Item[] = [
    {
      kind: "scalar",
      title: "TOTAL CLIENT",
      value: cards?.totalClients?.value ?? 0,
      delta: cards?.totalClients?.deltaLast2Months,
      noun: "registered",
      unit: "",
      icon: People,
      iconGrad: "from-[#12B76A] to-[#3CCB7F]",
      cardTint:
        "bg-[radial-gradient(130%_130%_at_100%_0%,#ECFDF3_0%,#FFFFFF_60%)]",
      hoverShadow: "hover:shadow-[0_22px_44px_-20px_rgba(18,183,106,0.4)]",
      glow: "bg-[#12B76A]/20",
      accent: "from-[#12B76A] to-[#3CCB7F]",
      valueClass: "text-[#067647]",
      watermark: "#12B76A",
    },
    {
      kind: "volume",
      title: "TOTAL COMMODITY",
      byUnit: commodityByUnit,
      deltaByUnit: commodityDeltaByUnit,
      byCommodity: totalCommodity?.byCommodity,
      noun: "added",
      icon: Box1,
      iconGrad: "from-[#3850d9] to-[#7a4cff]",
      cardTint:
        "bg-[radial-gradient(130%_130%_at_100%_0%,#EEF2FF_0%,#FFFFFF_60%)]",
      hoverShadow: "hover:shadow-[0_22px_44px_-20px_rgba(56,80,217,0.4)]",
      glow: "bg-[#3850d9]/20",
      accent: "from-[#3850d9] to-[#7a4cff]",
      valueClass: "text-[#1e2b8a]",
      watermark: "#3850d9",
    },
    {
      kind: "scalar",
      title: "UNDER LIEN",
      value: cards?.underLien?.value ?? 0,
      delta: cards?.underLien?.deltaLast2Months,
      noun: "added",
      unit: "",
      icon: BoxAdd,
      iconGrad: "from-[#F79009] to-[#FDB022]",
      cardTint:
        "bg-[radial-gradient(130%_130%_at_100%_0%,#FFF6E1_0%,#FFFFFF_60%)]",
      hoverShadow: "hover:shadow-[0_22px_44px_-20px_rgba(181,71,8,0.4)]",
      glow: "bg-[#F79009]/25",
      accent: "from-[#F79009] to-[#FDB022]",
      valueClass: "text-[#B54708]",
      watermark: "#F79009",
    },
    {
      kind: "scalar",
      title: "PENDING WITHDRAWAL",
      value: cards?.pendingWithdrawal?.value ?? 0,
      delta: cards?.pendingWithdrawal?.deltaLast2Months,
      noun: "requests",
      unit: "",
      icon: Maximize,
      iconGrad: "from-[#F04438] to-[#FB6C5F]",
      cardTint:
        "bg-[radial-gradient(130%_130%_at_100%_0%,#FEF3F2_0%,#FFFFFF_60%)]",
      hoverShadow: "hover:shadow-[0_22px_44px_-20px_rgba(240,68,56,0.4)]",
      glow: "bg-[#F04438]/20",
      accent: "from-[#F04438] to-[#FB6C5F]",
      valueClass: "text-[#B42318]",
      watermark: "#F04438",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {items.map((card, index) => {
        const Icon = card.icon;
        const cardInner = (
          <motion.div
            whileHover={{ y: -5 }}
            transition={{ type: "spring", stiffness: 300, damping: 22 }}
            className={`relative ${card.cardTint} rounded-2xl p-5 flex flex-col gap-4 border border-white/70 ring-1 ring-inset ring-black/[0.03] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_30px_-18px_rgba(16,24,40,0.18)] ${card.hoverShadow} transition-shadow duration-300 overflow-hidden group cursor-default`}
          >
            <Icon
              size={120}
              color={card.watermark}
              variant="Bold"
              className="pointer-events-none absolute -right-5 -bottom-6 opacity-[0.06] group-hover:opacity-[0.1] transition-opacity duration-500"
            />
            <div
              aria-hidden
              className={`pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full ${card.glow} blur-3xl opacity-40 group-hover:opacity-80 transition-opacity duration-500`}
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
            />

            <div className="relative flex items-start justify-between">
              <span
                className={`inline-flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br ${card.iconGrad} shadow-[0_8px_18px_-8px_rgba(16,24,40,0.45)] ring-1 ring-inset ring-white/30`}
              >
                <Icon size={20} color="#fff" variant="Bold" />
              </span>
              <span className="text-[10px] font-bold text-[#475467] uppercase tracking-[0.12em] pt-1">
                {card.title}
              </span>
            </div>

            <div className="relative flex flex-col gap-2 min-h-[44px]">
              {loading ? (
                <span className="inline-block h-9 w-24 rounded-lg bg-black/5 animate-pulse" />
              ) : card.kind === "scalar" ? (
                <div className="flex items-baseline gap-1.5">
                  <h3
                    className={`text-[2rem] leading-none font-extrabold tracking-tight tabular-nums ${card.valueClass}`}
                  >
                    <Counter target={card.value} />
                  </h3>
                  {card.unit && (
                    <span className="text-sm font-medium text-[#667085]">
                      {card.unit}
                    </span>
                  )}
                </div>
              ) : (
                <RotatingUnits
                  byUnit={card.byUnit}
                  valueClass={card.valueClass}
                  dotClass="bg-[#5925DC]"
                />
              )}

              {!loading && (
                <div className="flex items-center gap-2 flex-wrap">
                  {card.kind === "scalar" ? (
                    <ScalarDelta delta={card.delta} />
                  ) : (
                    <UnitDelta deltas={card.deltaByUnit} />
                  )}
                  <span className="text-xs text-[#667085]">
                    {card.noun} last 2 months
                  </span>
                </div>
              )}
            </div>

            <span
              aria-hidden
              className={`pointer-events-none absolute inset-x-4 bottom-2 h-[3px] rounded-full bg-gradient-to-r ${card.accent} opacity-60 group-hover:opacity-100 transition-opacity duration-300`}
            />
          </motion.div>
        );

        // Volume card gets a hover-card with the per-commodity breakdown.
        if (card.kind === "volume" && (card.byCommodity?.length ?? 0) > 0) {
          return (
            <HoverCard
              key={index}
              shadow="lg"
              radius="md"
              position="bottom-start"
              withinPortal
              transitionProps={{ transition: "pop", duration: 150 }}
            >
              <HoverCard.Target>{cardInner}</HoverCard.Target>
              <HoverCard.Dropdown className="!p-4 !border !border-gray-100">
                <div className="flex flex-col gap-2 min-w-[240px] max-w-[280px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-[#475467] uppercase tracking-[0.12em]">
                      By commodity
                    </span>
                    <span className="text-[10px] font-semibold text-[#98A2B3] tabular-nums">
                      {(card.byCommodity ?? []).length}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5 max-h-[260px] overflow-y-auto pr-1 -mr-1">
                    {(card.byCommodity ?? []).map((r, i) => (
                      <div
                        key={r.commodityId ?? `${r.name}-${i}`}
                        className="flex items-center justify-between gap-3 text-sm py-1"
                      >
                        <span className="text-[#475467] truncate">
                          {r.name ?? "—"}
                        </span>
                        <span className="font-semibold text-[#101828] tabular-nums whitespace-nowrap">
                          {fmtQty(r.quantity)} {prettyUnit(r.unit)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </HoverCard.Dropdown>
            </HoverCard>
          );
        }

        return <div key={index}>{cardInner}</div>;
      })}
    </div>
  );
};
