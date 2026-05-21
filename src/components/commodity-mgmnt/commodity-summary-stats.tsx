"use client";

import { useEffect } from "react";
import { Skeleton } from "@mantine/core";
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";
import {
  Box1,
  TrendUp,
  Lock,
  ReceiptItem,
} from "iconsax-reactjs";
import { useCommodityOverview } from "../../hooks/commodities/use-commodity-overview";
import { CommodityOverview } from "../../api/types/commodities";
import { formatUnit } from "../request-withdrawal/fee-utils";

interface CommoditySummaryStatsProps {
  commodityId: string | null;
  fallbackUnit?: string;
}

type StatCard = {
  Icon: React.ComponentType<{
    size?: number;
    color?: string;
    variant?: "Bold" | "Linear";
  }>;
  iconColor: string;
  iconBg: string;
  cardTint: string;
  hoverShadow: string;
  glow: string;
  accentFrom: string;
  accentTo: string;
  valueClass: string;
  getValue: (o: CommodityOverview) => number;
  label: string;
  subtext: string;
  withUnit?: boolean;
};

const stats: StatCard[] = [
  {
    Icon: Box1,
    iconColor: "#3850d9",
    iconBg: "bg-[#EEF2FF]",
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#EEF2FF_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(56,80,217,0.35)]",
    glow: "bg-[#3850d9]/20",
    accentFrom: "from-[#3850d9]",
    accentTo: "to-[#7a4cff]",
    valueClass: "text-[#1e2b8a]",
    getValue: (o) => o.totalQuantity,
    label: "Total Volume Held",
    subtext: "Aggregate volume across all receipts",
    withUnit: true,
  },
  {
    Icon: TrendUp,
    iconColor: "#12B76A",
    iconBg: "bg-[#ECFDF3]",
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#ECFDF3_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(18,183,106,0.3)]",
    glow: "bg-[#12B76A]/20",
    accentFrom: "from-[#12B76A]",
    accentTo: "to-[#3CCB7F]",
    valueClass: "text-[#067647]",
    getValue: (o) => o.availableQuantity,
    label: "Available",
    subtext: "Currently free to withdraw or trade",
    withUnit: true,
  },
  {
    Icon: Lock,
    iconColor: "#B54708",
    iconBg: "bg-[#FFFAEB]",
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#FFF6E1_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(181,71,8,0.3)]",
    glow: "bg-[#F79009]/25",
    accentFrom: "from-[#F79009]",
    accentTo: "to-[#FDB022]",
    valueClass: "text-[#B54708]",
    // Backend ships `lockedQuantity` directly (HELD_WITHDRAWAL + HELD_LOAN
    // + HELD_TRADE). Fall back to `total − available − pending` for
    // pre-migration payloads that don't include it yet.
    getValue: (o) =>
      typeof o.lockedQuantity === "number"
        ? o.lockedQuantity
        : Math.max(
            o.totalQuantity -
              o.availableQuantity -
              (o.pendingQuantity ?? 0),
            0
          ),
    label: "Locked",
    subtext: "Held against a withdrawal, loan or trade",
    withUnit: true,
  },
  {
    Icon: ReceiptItem,
    iconColor: "#5925DC",
    iconBg: "bg-[#F4F3FF]",
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(89,37,220,0.3)]",
    glow: "bg-[#5925DC]/20",
    accentFrom: "from-[#5925DC]",
    accentTo: "to-[#7a4cff]",
    valueClass: "text-[#5925DC]",
    getValue: (o) => o.activeReceiptCount ?? 0,
    label: "Active Receipts",
    subtext: "Receipts currently free to act on",
    withUnit: false,
  },
];

const Counter = ({ target }: { target: number }) => {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (v) => Math.round(v).toLocaleString());

  useEffect(() => {
    const controls = animate(count, target, {
      duration: 1.1,
      ease: [0.22, 1, 0.36, 1],
    });
    return controls.stop;
  }, [target, count]);

  return <motion.span>{rounded}</motion.span>;
};

export const CommoditySummaryStats = ({
  commodityId,
  fallbackUnit,
}: CommoditySummaryStatsProps) => {
  const { data, isLoading } = useCommodityOverview(commodityId);

  const unitLabel = formatUnit(data?.unit ?? fallbackUnit);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, idx) => {
        const numeric = data ? stat.getValue(data) : 0;
        const Icon = stat.Icon;

        return (
          <motion.div
            key={idx}
            whileHover={{ y: -4 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
            className={`relative ${stat.cardTint} rounded-2xl p-4 flex flex-col gap-3 border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] ${stat.hoverShadow} transition-shadow duration-300 overflow-hidden group`}
          >
            <div
              aria-hidden
              className={`pointer-events-none absolute -bottom-8 -right-8 w-32 h-32 rounded-full ${stat.glow} blur-3xl opacity-50 group-hover:opacity-90 transition-opacity duration-500`}
            />

            <div className="relative flex items-start justify-between">
              <span
                className={`inline-flex items-center justify-center w-10 h-10 rounded-xl ${stat.iconBg} ring-1 ring-inset ring-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]`}
              >
                <Icon size={20} color={stat.iconColor} variant="Bold" />
              </span>
            </div>

            <div className="relative flex flex-col gap-1">
              {isLoading ? (
                <Skeleton height={32} width="55%" radius="sm" />
              ) : (
                <span
                  className={`text-2xl font-bold tracking-tight tabular-nums ${stat.valueClass}`}
                >
                  <Counter target={numeric} />
                  {stat.withUnit && unitLabel ? (
                    <span className="text-sm font-medium text-[#667085] ml-1">
                      {unitLabel}
                    </span>
                  ) : null}
                </span>
              )}
              <span className="text-sm font-semibold text-[#344054]">
                {stat.label}
              </span>
              <span className="text-xs text-[#667085] leading-relaxed">
                {stat.subtext}
              </span>
            </div>

            {/* Accent stripe */}
            <span
              aria-hidden
              className={`pointer-events-none absolute inset-x-4 bottom-2 h-[2px] rounded-full bg-gradient-to-r ${stat.accentFrom} ${stat.accentTo} opacity-50 group-hover:opacity-100 transition-opacity duration-300`}
            />
          </motion.div>
        );
      })}
    </div>
  );
};
