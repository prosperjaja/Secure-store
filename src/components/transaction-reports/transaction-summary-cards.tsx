"use client";

import { useEffect } from "react";
import { Skeleton } from "@mantine/core";
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";
import { FaArrowRightArrowLeft } from "react-icons/fa6";
import { MdOutlineCallReceived, MdOutlineCallMade } from "react-icons/md";
import { GoLock } from "react-icons/go";

import { useMeTransactionStats } from "../../hooks/me/use-me-transaction-stats";
import { MeTransactionStats } from "../../api/types/me";

type CardConfig = {
  label: string;
  getValue: (stats: MeTransactionStats) => number;
  icon: React.ReactNode;
  iconColor: string;
  iconBg: string;
  cardTint: string;
  hoverShadow: string;
  glow: string;
  accentFrom: string;
  accentTo: string;
  valueClass: string;
};

const cards: CardConfig[] = [
  {
    label: "TOTAL TRANSACTIONS",
    getValue: (s) => s.totalTransactions ?? 0,
    icon: <FaArrowRightArrowLeft size={18} />,
    iconColor: "#7C3AED",
    iconBg: "bg-[#F4F3FF]",
    cardTint:
      "bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)]",
    hoverShadow: "hover:shadow-[0_18px_40px_-18px_rgba(124,58,237,0.35)]",
    glow: "bg-[#7C3AED]/20",
    accentFrom: "from-[#7C3AED]",
    accentTo: "to-[#A78BFA]",
    valueClass: "text-[#5925DC]",
  },
  {
    label: "WITHDRAWALS",
    getValue: (s) => s.withdrawals ?? 0,
    icon: <MdOutlineCallMade size={18} />,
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
    label: "DEPOSITS",
    getValue: (s) => s.deposits ?? 0,
    icon: <MdOutlineCallReceived size={18} />,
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
    label: "PLEDGES",
    getValue: (s) => s.pledges ?? 0,
    icon: <GoLock size={18} />,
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

const EMPTY_STATS: MeTransactionStats = {
  totalTransactions: 0,
  withdrawals: 0,
  deposits: 0,
  pledges: 0,
  dispatches: 0,
};

export const TransactionSummaryCards = () => {
  const { data, isLoading } = useMeTransactionStats();
  const stats = data ?? EMPTY_STATS;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, idx) => {
        const numeric = card.getValue(stats);
        return (
          <motion.div
            key={idx}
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
                style={{ color: card.iconColor }}
              >
                {card.icon}
              </span>
              <span className="text-[10px] font-bold text-[#475467] uppercase tracking-[0.1em]">
                {card.label}
              </span>
            </div>

            <div className="relative flex flex-col gap-1">
              {isLoading ? (
                <Skeleton height={32} width="55%" radius="sm" />
              ) : (
                <span
                  className={`text-3xl font-bold tracking-tight tabular-nums ${card.valueClass}`}
                >
                  <Counter target={numeric} />
                </span>
              )}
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
