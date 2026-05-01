"use client";

import { useEffect } from "react";
import { Weight, Box, BoxRemove } from "iconsax-reactjs";
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";

type CardDef = {
  title: string;
  value: number;
  unit: string;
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
    title: "TOTAL VOLUME",
    value: 85,
    unit: "(Metric tons)",
    subtitle: "+12 volume registered last 2 months",
    icon: Weight,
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
    title: "TOTAL DEPOSIT",
    value: 23,
    unit: "",
    subtitle: "+13 registered last 2 months",
    icon: Box,
    iconColor: "#3850d9",
    iconBg: "bg-[#EEF2FF]",
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#EEF2FF_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(56,80,217,0.3)]",
    glow: "bg-[#3850d9]/20",
    accentFrom: "from-[#3850d9]",
    accentTo: "to-[#7a4cff]",
    valueClass: "text-[#1e2b8a]",
  },
  {
    title: "TOTAL WITHDRAWAL",
    value: 10,
    unit: "",
    subtitle: "+4 withdrawal last 2 months",
    icon: BoxRemove,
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

export const CommodityOverviewCards = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
              <div className="flex items-baseline gap-1.5">
                <h3
                  className={`text-3xl font-bold tracking-tight tabular-nums ${card.valueClass}`}
                >
                  <Counter target={card.value} />
                </h3>
                {card.unit && (
                  <span className="text-sm font-medium text-[#667085]">
                    {card.unit}
                  </span>
                )}
              </div>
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
