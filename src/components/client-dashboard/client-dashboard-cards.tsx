"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { HoverCard, Skeleton } from "@mantine/core";
import { ArrowLeft2, ArrowRight2 } from "iconsax-reactjs";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";

import { FirstCard, FourthCard, SecondCard, ThirdCard } from "../shared/icons";
import { useMeDashboard } from "../../hooks/me/use-me-dashboard";
import {
  WmCommodityQty,
  WmTotalVolume,
  WmUnitQty,
} from "../../api/types/wm";

const ROTATE_PAGE_SIZE = 2;
const ROTATE_INTERVAL_MS = 4000;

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

const formatAmount = (n: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);

const fmtQty = (q?: number) =>
  typeof q === "number" ? q.toLocaleString() : "—";

const formatCurrency = (n: number, currency = "NGN") =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
  }).format(n);

const Counter = ({ target }: { target: number }) => {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (v) => formatAmount(Math.round(v)));

  useEffect(() => {
    const controls = animate(count, target, {
      duration: 1.1,
      ease: [0.22, 1, 0.36, 1],
    });
    return controls.stop;
  }, [target, count]);

  return <motion.span>{rounded}</motion.span>;
};

type CardStyle = {
  cardTint: string;
  hoverShadow: string;
  glow: string;
  accentFrom: string;
  accentTo: string;
  valueClass: string;
};

type ScalarCard = {
  kind: "scalar";
  title: string;
  description: string;
  icon: React.ReactNode;
  value: number;
  delta?: number;
  suffix?: string;
  style: CardStyle;
};

type VolumeCard = {
  kind: "volume";
  title: string;
  description: string;
  icon: React.ReactNode;
  units: WmUnitQty[];
  deltaByUnit?: WmUnitQty[];
  byCommodity?: WmCommodityQty[];
  style: CardStyle;
};

type Card = ScalarCard | VolumeCard;

const STYLES: Record<string, CardStyle> = {
  emerald: {
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#ECFDF3_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(18,183,106,0.3)]",
    glow: "bg-[#12B76A]/20",
    accentFrom: "from-[#12B76A]",
    accentTo: "to-[#3CCB7F]",
    valueClass: "text-[#067647]",
  },
  indigo: {
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(74,58,255,0.35)]",
    glow: "bg-[#4A3AFF]/20",
    accentFrom: "from-[#4A3AFF]",
    accentTo: "to-[#7a4cff]",
    valueClass: "text-[#1e2b8a]",
  },
  blue: {
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#EEF2FF_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(56,80,217,0.3)]",
    glow: "bg-[#3850d9]/20",
    accentFrom: "from-[#3850d9]",
    accentTo: "to-[#5b6dde]",
    valueClass: "text-[#1e2b8a]",
  },
  amber: {
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#FFF6E1_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(181,71,8,0.3)]",
    glow: "bg-[#F79009]/25",
    accentFrom: "from-[#F79009]",
    accentTo: "to-[#FDB022]",
    valueClass: "text-[#B54708]",
  },
  rose: {
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#FEF3F2_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(240,68,56,0.3)]",
    glow: "bg-[#F04438]/25",
    accentFrom: "from-[#F04438]",
    accentTo: "to-[#FB6C5F]",
    valueClass: "text-[#B42318]",
  },
  slate: {
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#F2F4F7_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(71,84,103,0.25)]",
    glow: "bg-[#475467]/15",
    accentFrom: "from-[#475467]",
    accentTo: "to-[#98A2B3]",
    valueClass: "text-[#344054]",
  },
};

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

  useEffect(() => setPage(0), [rows.length]);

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
      <span className={clsx("tabular-nums text-2xl font-bold", valueClass)}>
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
                className={clsx(
                  big ? "text-2xl" : "text-xl",
                  "leading-none font-extrabold tracking-tight tabular-nums",
                  valueClass
                )}
              >
                <Counter target={u.quantity ?? 0} />
              </span>
              <span className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider">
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
              className={clsx(
                "h-1 rounded-full transition-all",
                i === page % pages.length
                  ? "w-3 bg-[#5925DC]"
                  : "w-1 bg-[#D0D5DD]"
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const ScalarDelta = ({ delta }: { delta?: number }) => {
  if (typeof delta !== "number" || delta === 0) return null;
  const up = delta > 0;
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold",
        up ? "bg-[#ECFDF3] text-[#067647]" : "bg-[#FEF3F2] text-[#B42318]"
      )}
    >
      {up ? "+" : ""}
      {delta.toLocaleString()} last 2 months
    </span>
  );
};

const UnitDelta = ({ deltas }: { deltas?: WmUnitQty[] }) => {
  const rows = (deltas ?? []).filter(
    (u) => typeof u.quantity === "number" && (u.quantity as number) !== 0
  );
  if (rows.length === 0) return null;
  const up = (rows[0].quantity ?? 0) >= 0;
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold",
        up ? "bg-[#ECFDF3] text-[#067647]" : "bg-[#FEF3F2] text-[#B42318]"
      )}
    >
      {rows
        .map(
          (u) =>
            `${(u.quantity ?? 0) >= 0 ? "+" : ""}${fmtQty(u.quantity)} ${prettyUnit(
              u.unit
            )}`
        )
        .join(" · ")}
    </span>
  );
};

const buildCards = (
  cardsData: ReturnType<typeof useMeDashboard>["data"] extends infer T
    ? T extends { cards?: infer C }
      ? C
      : undefined
    : undefined
): Card[] => {
  const totalCommodity: WmTotalVolume | undefined = cardsData?.totalCommodity;

  return [
    {
      kind: "scalar",
      title: "Active Receipts",
      description: "Approved + leaf receipts you can act on",
      icon: <SecondCard />,
      value: cardsData?.activeReceipts?.value ?? 0,
      delta: cardsData?.activeReceipts?.deltaLast2Months,
      style: STYLES.emerald,
    },
    {
      kind: "volume",
      title: "Total Commodity",
      description: "Held volume — across every unit",
      icon: <FirstCard />,
      units: totalCommodity?.byUnit ?? [],
      deltaByUnit: totalCommodity?.deltaByUnit,
      byCommodity: totalCommodity?.byCommodity,
      style: STYLES.indigo,
    },
    {
      kind: "scalar",
      title: "Total Pledged",
      description: "Receipts collateralised against loans",
      icon: <FourthCard />,
      value: cardsData?.totalPledged?.value ?? 0,
      delta: cardsData?.totalPledged?.deltaLast2Months,
      style: STYLES.amber,
    },
    {
      kind: "scalar",
      title: "Under Lien",
      description: "Locked across loans and trades",
      icon: <FourthCard />,
      value: cardsData?.underLien?.value ?? 0,
      delta: cardsData?.underLien?.deltaLast2Months,
      style: STYLES.rose,
    },
    {
      kind: "scalar",
      title: "Pending Withdrawal",
      description: "Requests awaiting approval",
      icon: <ThirdCard />,
      value: cardsData?.pendingWithdrawal?.value ?? 0,
      delta: cardsData?.pendingWithdrawal?.deltaLast2Months,
      style: STYLES.blue,
    },
    {
      kind: "scalar",
      title: "Total Receipts",
      description: "Every receipt ever issued to you",
      icon: <SecondCard />,
      value: cardsData?.totalReceipts?.value ?? 0,
      delta: cardsData?.totalReceipts?.deltaLast2Months,
      style: STYLES.slate,
    },
  ];
};

export const ClientDashboardCards = () => {
  const { data, isLoading } = useMeDashboard();

  const cards = useMemo(() => buildCards(data?.cards), [data?.cards]);

  // Value card — placeholder until backend wires a price source.
  const valueCard = data?.cards?.totalValueNgn;
  const hasValueCard = Boolean(valueCard);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const epsilon = 2;
    setCanScrollLeft(el.scrollLeft > epsilon);
    setCanScrollRight(
      el.scrollLeft + el.clientWidth < el.scrollWidth - epsilon
    );
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    updateScrollState();
    el.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      el.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState, cards.length, isLoading]);

  const scrollByCard = (direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    // Scroll by roughly one visible card (clientWidth divided by however many
    // fit) — clamp to 280 so it's not a tiny nudge on wide screens.
    const cardWidth = Math.max(280, Math.min(el.clientWidth * 0.45, 320));
    el.scrollBy({ left: direction * cardWidth, behavior: "smooth" });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        {/* Edge fade hints — only when there's more to scroll in that direction */}
        <div
          aria-hidden
          className={clsx(
            "pointer-events-none absolute inset-y-0 left-0 w-10 z-[1] bg-gradient-to-r from-[#F4F3FF]/90 via-[#F4F3FF]/40 to-transparent transition-opacity duration-200",
            canScrollLeft ? "opacity-100" : "opacity-0"
          )}
        />
        <div
          aria-hidden
          className={clsx(
            "pointer-events-none absolute inset-y-0 right-0 w-10 z-[1] bg-gradient-to-l from-[#F4F3FF]/90 via-[#F4F3FF]/40 to-transparent transition-opacity duration-200",
            canScrollRight ? "opacity-100" : "opacity-0"
          )}
        />

        {/* Left nav */}
        <button
          type="button"
          aria-label="Previous cards"
          disabled={!canScrollLeft}
          onClick={() => scrollByCard(-1)}
          className={clsx(
            "absolute left-1 top-1/2 -translate-y-1/2 z-10 inline-flex items-center justify-center w-9 h-9 rounded-full bg-white border border-gray-100 shadow-[0_4px_14px_-6px_rgba(16,24,40,0.18)] transition-all duration-200",
            canScrollLeft
              ? "opacity-100 hover:scale-105 hover:bg-[#F4F3FF] cursor-pointer"
              : "opacity-0 pointer-events-none"
          )}
        >
          <ArrowLeft2 size={16} color="#475467" />
        </button>

        {/* Right nav */}
        <button
          type="button"
          aria-label="Next cards"
          disabled={!canScrollRight}
          onClick={() => scrollByCard(1)}
          className={clsx(
            "absolute right-1 top-1/2 -translate-y-1/2 z-10 inline-flex items-center justify-center w-9 h-9 rounded-full bg-white border border-gray-100 shadow-[0_4px_14px_-6px_rgba(16,24,40,0.18)] transition-all duration-200",
            canScrollRight
              ? "opacity-100 hover:scale-105 hover:bg-[#F4F3FF] cursor-pointer"
              : "opacity-0 pointer-events-none"
          )}
        >
          <ArrowRight2 size={16} color="#475467" />
        </button>

        <div
          ref={scrollerRef}
          className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 px-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
        >
          {cards.map((card, idx) => {
          const cardInner = (
            <motion.div
              whileHover={{ y: -4 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
              className={clsx(
                "relative p-4 rounded-2xl flex flex-col gap-2 border border-gray-100 overflow-hidden group h-full",
                "shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-shadow duration-300",
                card.style.cardTint,
                card.style.hoverShadow
              )}
            >
              <div
                aria-hidden
                className={clsx(
                  "pointer-events-none absolute -bottom-8 -right-8 w-32 h-32 rounded-full blur-3xl opacity-50 group-hover:opacity-90 transition-opacity duration-500",
                  card.style.glow
                )}
              />

              <div className="relative flex items-center gap-4 justify-between">
                <div className="flex items-center gap-2">{card.icon}</div>
              </div>

              {isLoading ? (
                <>
                  <Skeleton height={28} width="60%" radius="sm" />
                  <Skeleton height={14} width="40%" radius="sm" mt={4} />
                  <Skeleton height={10} width="70%" radius="sm" mt={4} />
                </>
              ) : (
                <>
                  <h3
                    className={clsx(
                      "relative text-2xl font-bold tracking-tight flex items-baseline gap-1.5 min-h-[2rem]",
                      card.style.valueClass
                    )}
                  >
                    {card.kind === "volume" ? (
                      <RotatingUnits
                        byUnit={card.units}
                        valueClass={card.style.valueClass}
                      />
                    ) : (
                      <span className="tabular-nums">
                        <Counter target={card.value} />
                      </span>
                    )}
                  </h3>
                  <p className="relative text-sm text-[#0E1C43] font-medium">
                    {card.title}
                  </p>
                  <p className="relative text-[10px] font-medium text-[#667085] leading-relaxed">
                    {card.description}
                  </p>

                  <div className="relative pt-1.5">
                    {card.kind === "volume" ? (
                      <UnitDelta deltas={card.deltaByUnit} />
                    ) : (
                      <ScalarDelta delta={card.delta} />
                    )}
                  </div>

                  <span
                    aria-hidden
                    className={clsx(
                      "pointer-events-none absolute inset-x-4 bottom-2 h-[2px] rounded-full bg-gradient-to-r opacity-50 group-hover:opacity-100 transition-opacity duration-300",
                      card.style.accentFrom,
                      card.style.accentTo
                    )}
                  />
                </>
              )}
            </motion.div>
          );

          if (card.kind === "volume" && (card.byCommodity?.length ?? 0) > 0) {
            return (
              <HoverCard
                key={idx}
                shadow="lg"
                radius="md"
                position="bottom-start"
                withinPortal
                transitionProps={{ transition: "pop", duration: 150 }}
              >
                <HoverCard.Target>
                  <div className="cursor-default h-full w-[260px] shrink-0 snap-start">
                    {cardInner}
                  </div>
                </HoverCard.Target>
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

          return (
            <div
              key={idx}
              className="w-[260px] shrink-0 snap-start"
            >
              {cardInner}
            </div>
          );
        })}
        </div>
      </div>

      {/* Estimated value placeholder — the backend currently sends 0 here
          while a price source is being wired. We render the row so the
          layout is stable, with a soft note. */}
      {hasValueCard && (
        <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-4 flex items-center justify-between gap-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-bold text-[#475467] uppercase tracking-[0.14em]">
              Estimated commodity value
            </span>
            <span className="text-2xl font-bold tracking-tight tabular-nums text-[#1e2b8a]">
              {formatCurrency(valueCard?.value ?? 0, valueCard?.currency)}
            </span>
          </div>
          <span className="text-[11px] font-semibold text-[#5925DC] bg-[#F4F3FF] ring-1 ring-inset ring-[#E0DDFF] px-2 py-1 rounded-full">
            Pending price source
          </span>
        </div>
      )}

      {/* System Status — small panel under the cards */}
      <SystemStatusPanel
        loading={isLoading}
        deposits={data?.systemStatus?.totalDeposits}
        withdrawals={data?.systemStatus?.totalWithdrawals}
      />
    </div>
  );
};

const SystemStatusPanel = ({
  loading,
  deposits,
  withdrawals,
}: {
  loading: boolean;
  deposits?: number;
  withdrawals?: number;
}) => {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-gradient-to-r from-[#FBFAFF] via-white to-[#FBFAFF] p-4 flex items-center justify-between gap-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex-wrap">
      <div className="flex items-center gap-2">
        <span className="relative inline-flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
        </span>
        <span className="text-[11px] font-bold text-[#475467] uppercase tracking-[0.12em]">
          System status
        </span>
      </div>
      <div className="flex items-center gap-6">
        <Metric loading={loading} label="Total deposits" value={deposits} />
        <Metric
          loading={loading}
          label="Total withdrawals"
          value={withdrawals}
        />
      </div>
    </div>
  );
};

const Metric = ({
  loading,
  label,
  value,
}: {
  loading: boolean;
  label: string;
  value?: number;
}) => (
  <div className="flex flex-col items-end gap-0.5">
    <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
      {label}
    </span>
    {loading ? (
      <Skeleton height={18} width={60} radius="sm" />
    ) : (
      <span className="text-base font-bold tabular-nums text-[#101828]">
        {typeof value === "number" ? value.toLocaleString() : "—"}
      </span>
    )}
  </div>
);
