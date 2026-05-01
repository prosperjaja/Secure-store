"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { Skeleton } from "@mantine/core";
import { ArrowLeft2, ArrowRight2 } from "iconsax-reactjs";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";
import { FirstCard, FourthCard, SecondCard, ThirdCard } from "../shared/icons";
import { useDashboardSummary } from "../../hooks/dashboard/use-dashboard-summary";
import { DashboardSummary } from "../../api/types/dashboard";

type VolumeUnit = { label: string; short: string };

// Backend returns `totalVolume` as a single aggregate; we treat it as the
// base unit (Kilograms) and derive the other two on the client. The L
// conversion is a 1:1 approximation (water density) — swap in a per
// commodity density if/when the backend enriches the payload.
const VOLUME_UNITS: VolumeUnit[] = [
  { label: "Kilograms", short: "kg" },
  { label: "Metric Tonnes", short: "MT" },
  { label: "Liters", short: "L" },
];

const convertFromKg = (kg: number, short: VolumeUnit["short"]): number => {
  switch (short) {
    case "MT":
      return kg / 1000;
    case "L":
      return kg;
    case "kg":
    default:
      return kg;
  }
};

const formatAmount = (n: number) =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(n);

type CardConfig = {
  title: string;
  getValue: (s: DashboardSummary) => number;
  description: string;
  icon: React.ReactNode;
  suffix?: string;
  isVolume?: boolean;
  cardTint: string;
  hoverShadow: string;
  glow: string;
  accentFrom: string;
  accentTo: string;
  valueClass: string;
};

const cards: CardConfig[] = [
  {
    title: "Total Volume Held",
    getValue: (s) => s.totalVolume ?? 0,
    description: "Aggregated volume across all active receipts",
    icon: <FirstCard />,
    isVolume: true,
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(74,58,255,0.35)]",
    glow: "bg-[#4A3AFF]/20",
    accentFrom: "from-[#4A3AFF]",
    accentTo: "to-[#7a4cff]",
    valueClass: "text-[#1e2b8a]",
  },
  {
    title: "Active Receipts",
    getValue: (s) => s.activeReceipts ?? 0,
    description: "Receipts currently available to act on",
    icon: <SecondCard />,
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#ECFDF3_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(18,183,106,0.3)]",
    glow: "bg-[#12B76A]/20",
    accentFrom: "from-[#12B76A]",
    accentTo: "to-[#3CCB7F]",
    valueClass: "text-[#067647]",
  },
  {
    title: "Total Value",
    getValue: (s) => s.totalValue ?? 0,
    description: "Estimated commodity value",
    icon: <ThirdCard />,
    suffix: "NGN",
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#EEF2FF_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(56,80,217,0.3)]",
    glow: "bg-[#3850d9]/20",
    accentFrom: "from-[#3850d9]",
    accentTo: "to-[#5b6dde]",
    valueClass: "text-[#1e2b8a]",
  },
  {
    title: "Total Pledged",
    getValue: () => 0,
    description: "Collateralised against active loans",
    icon: <FourthCard />,
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#FFF6E1_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(181,71,8,0.3)]",
    glow: "bg-[#F79009]/25",
    accentFrom: "from-[#F79009]",
    accentTo: "to-[#FDB022]",
    valueClass: "text-[#B54708]",
  },
];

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

export const ClientDashboardCards = () => {
  const { data, isLoading } = useDashboardSummary();
  const [unitIndex, setUnitIndex] = useState(0);

  const rotateUnit = (direction: 1 | -1) => {
    setUnitIndex(
      (prev) => (prev + direction + VOLUME_UNITS.length) % VOLUME_UNITS.length
    );
  };

  useEffect(() => {
    const id = window.setInterval(() => rotateUnit(1), 10_000);
    return () => window.clearInterval(id);
  }, []);

  const unit = VOLUME_UNITS[unitIndex];

  const renderVolumeValue = (card: CardConfig) => {
    const raw = data ? card.getValue(data) : 0;
    return formatAmount(convertFromKg(raw, unit.short));
  };

  return (
    <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, idx) => {
        const numeric = data ? card.getValue(data) : 0;

        return (
          <motion.div
            key={idx}
            whileHover={{ y: -4 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
            className={clsx(
              "relative p-4 rounded-2xl flex flex-col gap-2 border border-gray-100 overflow-hidden group",
              "shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-shadow duration-300",
              card.cardTint,
              card.hoverShadow,
              card.isVolume && "group"
            )}
          >
            {/* Decorative blurred glow */}
            <div
              aria-hidden
              className={clsx(
                "pointer-events-none absolute -bottom-8 -right-8 w-32 h-32 rounded-full blur-3xl opacity-50 group-hover:opacity-90 transition-opacity duration-500",
                card.glow
              )}
            />

            {card.isVolume && (
              <>
                <button
                  type="button"
                  onClick={() => rotateUnit(-1)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-white hover:bg-gray-50 rounded-full cursor-pointer transition-all duration-200 shadow-md opacity-0 group-hover:opacity-100 z-50 border border-gray-100"
                  aria-label="Previous unit"
                >
                  <ArrowLeft2 size={14} color="#667085" />
                </button>
                <button
                  type="button"
                  onClick={() => rotateUnit(1)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-white hover:bg-gray-50 rounded-full cursor-pointer transition-all duration-200 shadow-md opacity-0 group-hover:opacity-100 z-50 border border-gray-100"
                  aria-label="Next unit"
                >
                  <ArrowRight2 size={14} color="#667085" />
                </button>
              </>
            )}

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
                    card.valueClass
                  )}
                >
                  {card.isVolume ? (
                    <span className="relative inline-flex items-baseline gap-1.5">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={`val-${unit.short}`}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                          className="tabular-nums"
                        >
                          {renderVolumeValue(card)}
                        </motion.span>
                      </AnimatePresence>
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={`unit-${unit.short}`}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                          className="text-xs font-semibold text-[#4A3AFF] bg-[#F4F3FF] border border-[#E0DDFF] px-1.5 py-0.5 rounded-md uppercase tracking-wider"
                        >
                          {unit.short}
                        </motion.span>
                      </AnimatePresence>
                    </span>
                  ) : (
                    <span className="tabular-nums">
                      <Counter target={numeric} />
                    </span>
                  )}
                  {card.suffix ? (
                    <span className="text-sm font-medium text-[#667085]">
                      {card.suffix}
                    </span>
                  ) : null}
                </h3>
                <p className="relative text-sm text-[#0E1C43] font-medium">
                  {card.title}
                </p>
                <p className="relative text-[10px] font-medium text-[#667085] leading-relaxed">
                  {card.description}
                </p>

                {/* Decorative accent stripe */}
                <span
                  aria-hidden
                  className={clsx(
                    "pointer-events-none absolute inset-x-4 bottom-2 h-[2px] rounded-full bg-gradient-to-r opacity-50 group-hover:opacity-100 transition-opacity duration-300",
                    card.accentFrom,
                    card.accentTo
                  )}
                />
              </>
            )}
          </motion.div>
        );
      })}
    </div>
  );
};
