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
  ArchiveBook,
  TickCircle,
  ShieldTick,
  ImportSquare,
} from "iconsax-reactjs";
import { useReceiptStats } from "../../hooks/receipts/use-receipt-stats";
import { ReceiptStats } from "../../api/types/receipts";

type CardDef = {
  label: string;
  value: (s: ReceiptStats) => number;
  description: string;
  iconBg: string;
  iconColor: string;
  accent: string;
  cardTint: string;
  ringHover: string;
  barFrom: string;
  barTo: string;
  glow: string;
  icon: React.ComponentType<{
    size?: number;
    color?: string;
    variant?: "Bold" | "Linear";
  }>;
};

const cards: CardDef[] = [
  {
    label: "TOTAL RECEIPTS",
    value: (s) => s.totalIssued ?? 0,
    description: "All receipts issued to your account",
    iconBg: "bg-[#EEF2FF]",
    iconColor: "#3850d9",
    accent: "text-[#1e2b8a]",
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#EEF2FF_0%,#FFFFFF_55%)]",
    ringHover: "hover:shadow-[0_18px_40px_-18px_rgba(56,80,217,0.4)]",
    barFrom: "from-[#3850d9]",
    barTo: "to-[#7a4cff]",
    glow: "bg-[#3850d9]/20",
    icon: ArchiveBook,
  },
  {
    label: "ACTIVE",
    value: (s) =>
      Math.max(
        (s.totalIssued ?? 0) - (s.totalPledged ?? 0) - (s.totalWithdrawn ?? 0),
        0
      ),
    description: "Receipts currently available to act on",
    iconBg: "bg-[#ECFDF3]",
    iconColor: "#12B76A",
    accent: "text-[#067647]",
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#ECFDF3_0%,#FFFFFF_55%)]",
    ringHover: "hover:shadow-[0_18px_40px_-18px_rgba(18,183,106,0.4)]",
    barFrom: "from-[#12B76A]",
    barTo: "to-[#3CCB7F]",
    glow: "bg-[#12B76A]/25",
    icon: TickCircle,
  },
  {
    label: "PLEDGED",
    value: (s) => s.totalPledged ?? 0,
    description: "Locked against active loans",
    iconBg: "bg-[#FFFAEB]",
    iconColor: "#B54708",
    accent: "text-[#B54708]",
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#FFF6E1_0%,#FFFFFF_55%)]",
    ringHover: "hover:shadow-[0_18px_40px_-18px_rgba(181,71,8,0.35)]",
    barFrom: "from-[#F79009]",
    barTo: "to-[#FDB022]",
    glow: "bg-[#F79009]/25",
    icon: ShieldTick,
  },
  {
    label: "WITHDRAWN",
    value: (s) => s.totalWithdrawn ?? 0,
    description: "Commodities taken out of storage",
    iconBg: "bg-[#F2F4F7]",
    iconColor: "#475467",
    accent: "text-[#344054]",
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#F2F4F7_0%,#FFFFFF_55%)]",
    ringHover: "hover:shadow-[0_18px_40px_-18px_rgba(71,84,103,0.3)]",
    barFrom: "from-[#667085]",
    barTo: "to-[#98A2B3]",
    glow: "bg-[#667085]/20",
    icon: ImportSquare,
  },
];

const Counter = ({ target }: { target: number }) => {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (v) =>
    Math.round(v).toLocaleString()
  );

  useEffect(() => {
    const controls = animate(count, target, {
      duration: 1.1,
      ease: [0.22, 1, 0.36, 1],
    });
    return controls.stop;
  }, [target, count]);

  return <motion.span>{rounded}</motion.span>;
};

export const StatsCards = () => {
  const { data, isLoading } = useReceiptStats();

  // Real proportion: each card vs total issued.
  const total = data?.totalIssued ?? 0;
  const proportion = (n: number) =>
    total > 0 ? Math.min(100, Math.round((n / total) * 100)) : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        const numeric = data ? card.value(data) : 0;
        const pct = card.label === "TOTAL RECEIPTS" ? 100 : proportion(numeric);

        return (
          <motion.div
            key={idx}
            whileHover={{ y: -4 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
            className={`relative ${card.cardTint} rounded-2xl p-5 flex flex-col gap-3 border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] ${card.ringHover} transition-shadow duration-300 overflow-hidden group`}
          >
            {/* Decorative blurred icon */}
            <div
              aria-hidden
              className={`pointer-events-none absolute -bottom-8 -right-6 w-32 h-32 rounded-full ${card.glow} blur-3xl opacity-60 group-hover:opacity-100 transition-opacity duration-500`}
            />
            <Icon
              size={120}
              color={card.iconColor}
              variant="Bold"
              {...({
                "aria-hidden": true,
                className:
                  "pointer-events-none absolute -bottom-6 -right-4 opacity-[0.06] group-hover:opacity-[0.1] transition-opacity duration-500",
              } as React.SVGAttributes<SVGElement>)}
            />

            <div className="relative flex items-start justify-between">
              <span
                className={`inline-flex items-center justify-center w-10 h-10 rounded-xl ${card.iconBg} ring-1 ring-inset ring-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]`}
              >
                <Icon size={20} color={card.iconColor} variant="Bold" />
              </span>
              <span className="text-[10px] font-bold text-[#475467] uppercase tracking-[0.1em]">
                {card.label}
              </span>
            </div>

            <div className="relative flex flex-col gap-1.5">
              {isLoading ? (
                <Skeleton height={36} width="55%" radius="sm" />
              ) : (
                <span
                  className={`text-3xl font-bold tracking-tight tabular-nums ${card.accent}`}
                >
                  <Counter target={numeric} />
                </span>
              )}
              <p className="text-xs font-medium text-[#475467] leading-relaxed max-w-[90%]">
                {card.description}
              </p>
            </div>

            {/* Progress bar */}
            <div className="relative mt-1 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
                <span>
                  {card.label === "TOTAL RECEIPTS"
                    ? "Issued"
                    : "Share of total"}
                </span>
                <span className="tabular-nums text-[#101828]">{pct}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-gray-100/80 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{
                    duration: 1.1,
                    delay: 0.1 + idx * 0.05,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`h-full rounded-full bg-gradient-to-r ${card.barFrom} ${card.barTo}`}
                />
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};
