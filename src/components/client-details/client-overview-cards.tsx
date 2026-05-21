"use client";

import { useEffect } from "react";
import { Receipt1, Box1, Lock1, CloseCircle } from "iconsax-reactjs";
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";

interface ClientOverviewCardsProps {
  activeReceipt: number;
  totalReceipt: number;
  underLien: number;
  cancelled: number;
  loading?: boolean;
}

const Counter = ({ target }: { target: number }) => {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (v) =>
    Math.round(v).toLocaleString()
  );
  useEffect(() => {
    const c = animate(count, target, {
      duration: 1,
      ease: [0.22, 1, 0.36, 1],
    });
    return c.stop;
  }, [target, count]);
  return <motion.span>{rounded}</motion.span>;
};

export const ClientOverviewCards = ({
  activeReceipt,
  totalReceipt,
  underLien,
  cancelled,
  loading,
}: ClientOverviewCardsProps) => {
  const cards = [
    {
      title: "ACTIVE RECEIPT",
      value: activeReceipt,
      subtitle: "Currently active warehouse receipts",
      icon: Receipt1,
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
      title: "TOTAL RECEIPT",
      value: totalReceipt,
      subtitle: "All receipts ever issued",
      icon: Box1,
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
      title: "UNDER LIEN",
      value: underLien,
      subtitle: "Pledged or held against a loan",
      icon: Lock1,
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
      title: "CANCELLED",
      value: cancelled,
      subtitle: "Voided or cancelled receipts",
      icon: CloseCircle,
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
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={index}
            whileHover={{ y: -5 }}
            transition={{ type: "spring", stiffness: 300, damping: 22 }}
            className={`relative ${card.cardTint} rounded-2xl p-5 flex flex-col gap-4 border border-white/70 ring-1 ring-inset ring-black/[0.03] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_30px_-18px_rgba(16,24,40,0.18)] ${card.hoverShadow} transition-shadow duration-300 overflow-hidden group`}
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

            <div className="relative flex flex-col gap-1.5">
              {loading ? (
                <span className="inline-block h-9 w-16 rounded-lg bg-black/5 animate-pulse" />
              ) : (
                <h3
                  className={`text-[2rem] leading-none font-extrabold tracking-tight tabular-nums ${card.valueClass}`}
                >
                  <Counter target={card.value} />
                </h3>
              )}
              <p className="text-xs font-medium text-[#475467]">
                {card.subtitle}
              </p>
            </div>

            <span
              aria-hidden
              className={`pointer-events-none absolute inset-x-4 bottom-2 h-[3px] rounded-full bg-gradient-to-r ${card.accent} opacity-60 group-hover:opacity-100 transition-opacity duration-300`}
            />
          </motion.div>
        );
      })}
    </div>
  );
};
