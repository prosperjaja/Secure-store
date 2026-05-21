"use client";

import { Skeleton } from "@mantine/core";
import { Box1, People, Receipt1, Wallet } from "iconsax-reactjs";

import { AdminWarehouseSummary } from "../../api/types/admin-warehouses";

type Tone = {
  accent: string;
  iconBg: string;
  iconColor: string;
};

const TONES: Record<string, Tone> = {
  indigo: {
    accent:
      "bg-gradient-to-r from-[#4F46E5] via-[#7a4cff] to-[#3850d9] opacity-90",
    iconBg: "bg-[#EEF2FF]",
    iconColor: "#4F46E5",
  },
  amber: {
    accent:
      "bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#D97706] opacity-90",
    iconBg: "bg-[#FFFBEB]",
    iconColor: "#B45309",
  },
  emerald: {
    accent:
      "bg-gradient-to-r from-[#10B981] via-[#34D399] to-[#059669] opacity-90",
    iconBg: "bg-[#ECFDF5]",
    iconColor: "#047857",
  },
  rose: {
    accent:
      "bg-gradient-to-r from-[#F43F5E] via-[#FB7185] to-[#E11D48] opacity-90",
    iconBg: "bg-[#FFF1F2]",
    iconColor: "#E11D48",
  },
};

type Props = {
  summary?: AdminWarehouseSummary;
  isLoading: boolean;
};

const formatNumber = (n?: number) =>
  typeof n === "number" ? n.toLocaleString() : "—";

const formatMt = (n?: number) =>
  typeof n === "number" ? `${n.toLocaleString()} MT` : "—";

const formatMoney = (n?: number, currency?: string) => {
  if (typeof n !== "number") return "—";
  const symbol =
    currency === "USD"
      ? "$"
      : currency === "EUR"
      ? "€"
      : currency === "GBP"
      ? "£"
      : "₦";
  return `${symbol}${n.toLocaleString()}`;
};

export const WarehousePortfolioCards = ({ summary, isLoading }: Props) => {
  const totalCommodity =
    typeof summary?.totalCommodityMt === "number"
      ? formatMt(summary.totalCommodityMt)
      : formatNumber(summary?.totalCommodity);

  const cards = [
    {
      title: "TOTAL CLIENTS",
      value: formatNumber(summary?.totalClients),
      caption: "depositors with active receipts",
      icon: People,
      tone: TONES.indigo,
    },
    {
      title: "TOTAL COMMODITY",
      value: totalCommodity,
      caption: "currently stored at this warehouse",
      icon: Box1,
      tone: TONES.amber,
    },
    {
      title: "TOTAL RECEIPTS",
      value: formatNumber(summary?.totalReceipts),
      caption: "warehouse receipts issued",
      icon: Receipt1,
      tone: TONES.emerald,
    },
    {
      title: "TOTAL STORAGE FEE",
      value: formatMoney(summary?.totalStorageFee, summary?.currency),
      caption: "billed across active receipts",
      icon: Wallet,
      tone: TONES.rose,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="relative overflow-hidden rounded-2xl bg-white border border-gray-100 p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] transition-shadow duration-200 hover:shadow-[0_2px_4px_rgba(16,24,40,0.06),0_16px_32px_-16px_rgba(16,24,40,0.16)]"
          >
            <span
              aria-hidden
              className={`pointer-events-none absolute inset-x-0 top-0 h-1 ${card.tone.accent}`}
            />

            <div className="flex items-start justify-between gap-3">
              <span className="text-[10px] font-bold text-[#475467] uppercase tracking-[0.14em]">
                {card.title}
              </span>
              <span
                className={`inline-flex items-center justify-center w-9 h-9 rounded-xl ${card.tone.iconBg}`}
              >
                <Icon size={18} color={card.tone.iconColor} variant="Bold" />
              </span>
            </div>

            <div className="mt-3">
              {isLoading ? (
                <Skeleton height={32} width={80} radius="md" />
              ) : (
                <span className="text-3xl font-bold text-[#101828] tabular-nums tracking-tight">
                  {card.value}
                </span>
              )}
            </div>

            <p className="mt-2 text-xs text-[#667085]">{card.caption}</p>
          </div>
        );
      })}
    </div>
  );
};
