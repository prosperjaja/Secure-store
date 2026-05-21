"use client";

import { useEffect } from "react";
import { Graph, Box, Archive, TrendUp } from "iconsax-reactjs";
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";

import { WmTransactionStats } from "@/src/api/types/wm";

type CardDef = {
  title: string;
  value: number;
  subtitle: string;
  icon: React.ComponentType<{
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
};

const cards: CardDef[] = [
  {
    title: "TOTAL TRANSACTION",
    value: 420,
    subtitle: "+13 registered last 2 months",
    icon: Graph,
    iconColor: "#5925DC",
    iconBg: "bg-[#F4F3FF]",
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(89,37,220,0.3)]",
    glow: "bg-[#5925DC]/20",
    accentFrom: "from-[#5925DC]",
    accentTo: "to-[#7a4cff]",
    valueClass: "text-[#5925DC]",
  },
  {
    title: "TOTAL DEPOSIT",
    value: 56,
    subtitle: "+12% collected last 2 months",
    icon: Box,
    iconColor: "#12B76A",
    iconBg: "bg-[#ECFDF3]",
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#ECFDF3_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(18,183,106,0.3)]",
    glow: "bg-[#12B76A]/20",
    accentFrom: "from-[#12B76A]",
    accentTo: "to-[#3CCB7F]",
    valueClass: "text-[#067647]",
  },
  {
    title: "TOTAL PLEDGES",
    value: 72,
    subtitle: "+3 pledged in last 2 months",
    icon: Archive,
    iconColor: "#B54708",
    iconBg: "bg-[#FFFAEB]",
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#FFF6E1_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(181,71,8,0.3)]",
    glow: "bg-[#F79009]/25",
    accentFrom: "from-[#F79009]",
    accentTo: "to-[#FDB022]",
    valueClass: "text-[#B54708]",
  },
  {
    title: "TOTAL DISPATCHES",
    value: 100,
    subtitle: "+4 dispatched last 2 months",
    icon: TrendUp,
    iconColor: "#F04438",
    iconBg: "bg-[#FEF3F2]",
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#FEF3F2_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(240,68,56,0.3)]",
    glow: "bg-[#F04438]/20",
    accentFrom: "from-[#F04438]",
    accentTo: "to-[#FB6C5F]",
    valueClass: "text-[#B42318]",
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

const valueFor = (title: string, stats?: WmTransactionStats): number => {
  switch (title) {
    case "TOTAL TRANSACTION":
      return stats?.totalTransaction ?? stats?.total ?? 0;
    case "TOTAL DEPOSIT":
      return stats?.totalDeposit ?? stats?.deposit ?? 0;
    case "TOTAL PLEDGES":
      return stats?.totalPledges ?? stats?.pledges ?? 0;
    case "TOTAL DISPATCHES":
      return stats?.totalDispatches ?? stats?.dispatches ?? 0;
    default:
      return 0;
  }
};

export const TransactionOverviewCards = ({
  stats,
  loading,
}: {
  stats?: WmTransactionStats;
  loading?: boolean;
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={index}
            whileHover={{ y: -4 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
            className={`relative ${card.cardTint} rounded-2xl p-5 flex flex-col gap-3 border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] ${card.hoverShadow} transition-shadow duration-300 overflow-hidden group`}
          >
            <div
              aria-hidden
              className={`pointer-events-none absolute -bottom-8 -right-8 w-32 h-32 rounded-full ${card.glow} blur-3xl opacity-50 group-hover:opacity-90 transition-opacity duration-500`}
            />

            <div className="relative flex items-start justify-between">
              <span
                className={`inline-flex items-center justify-center w-10 h-10 rounded-xl ${card.iconBg} ring-1 ring-inset ring-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]`}
              >
                <Icon size={20} color={card.iconColor} variant="Bold" />
              </span>
              <span className="text-[10px] font-bold text-[#475467] uppercase tracking-[0.1em]">
                {card.title}
              </span>
            </div>

            <div className="relative flex flex-col gap-1">
              <h3
                className={`text-3xl font-bold tracking-tight tabular-nums ${card.valueClass}`}
              >
                {loading ? (
                  <span className="inline-block h-8 w-16 rounded bg-black/5 animate-pulse" />
                ) : (
                  <Counter target={valueFor(card.title, stats)} />
                )}
              </h3>
              <p className="text-xs font-medium text-[#475467] leading-relaxed">
                {card.subtitle}
              </p>
            </div>

            <span
              aria-hidden
              className={`pointer-events-none absolute inset-x-4 bottom-2 h-[2px] rounded-full bg-gradient-to-r ${card.accentFrom} ${card.accentTo} opacity-50 group-hover:opacity-100 transition-opacity duration-300`}
            />
          </motion.div>
        );
      })}
    </div>
  );
};
