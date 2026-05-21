"use client";

import { Skeleton } from "@mantine/core";
import {
  ArrowUp,
  People,
  ShieldCross,
  UserTick,
} from "iconsax-reactjs";

import { ManagerListStats } from "../../api/types/managers";

type Tone = {
  accent: string;
  iconBg: string;
  iconColor: string;
  trendBg: string;
  trendText: string;
};

const TONES: Record<string, Tone> = {
  indigo: {
    accent:
      "bg-gradient-to-r from-[#4F46E5] via-[#7a4cff] to-[#3850d9] opacity-90",
    iconBg: "bg-[#EEF2FF]",
    iconColor: "#4F46E5",
    trendBg: "bg-[#F4F3FF]",
    trendText: "text-[#5925DC]",
  },
  emerald: {
    accent:
      "bg-gradient-to-r from-[#10B981] via-[#34D399] to-[#059669] opacity-90",
    iconBg: "bg-[#ECFDF5]",
    iconColor: "#047857",
    trendBg: "bg-[#ECFDF5]",
    trendText: "text-[#047857]",
  },
  rose: {
    accent:
      "bg-gradient-to-r from-[#F43F5E] via-[#FB7185] to-[#E11D48] opacity-90",
    iconBg: "bg-[#FFF1F2]",
    iconColor: "#E11D48",
    trendBg: "bg-[#FFF1F2]",
    trendText: "text-[#9F1239]",
  },
};

type Props = {
  stats?: ManagerListStats;
  isLoading: boolean;
};

const formatValue = (n?: number) =>
  typeof n === "number" ? n.toLocaleString() : "—";

export const ManagersOverviewCards = ({ stats, isLoading }: Props) => {
  const inactiveTotal =
    typeof stats?.inactive === "number" ||
    typeof stats?.suspended === "number" ||
    typeof stats?.deactivated === "number"
      ? (stats?.inactive ?? 0) +
        (stats?.suspended ?? 0) +
        (stats?.deactivated ?? 0)
      : undefined;

  const cards = [
    {
      title: "TOTAL MANAGERS",
      value: stats?.total,
      delta:
        typeof stats?.newlyRegistered === "number"
          ? `+${stats.newlyRegistered}`
          : undefined,
      caption:
        typeof stats?.newlyRegistered === "number"
          ? "added recently"
          : "across your tenant",
      icon: People,
      tone: TONES.indigo,
    },
    {
      title: "ACTIVE MANAGERS",
      value: stats?.active,
      caption: "currently active and signed in",
      icon: UserTick,
      tone: TONES.emerald,
    },
    {
      title: "INACTIVE / SUSPENDED",
      value: inactiveTotal,
      caption: "includes suspended & deactivated",
      icon: ShieldCross,
      tone: TONES.rose,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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

            <div className="mt-3 flex items-baseline gap-1.5">
              {isLoading ? (
                <Skeleton height={32} width={64} radius="md" />
              ) : (
                <span className="text-3xl font-bold text-[#101828] tabular-nums tracking-tight">
                  {formatValue(card.value)}
                </span>
              )}
            </div>

            <div className="mt-2.5 flex items-center gap-2 flex-wrap">
              {card.delta && (
                <span
                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${card.tone.trendBg} ${card.tone.trendText} ring-1 ring-inset ring-current/15`}
                >
                  <ArrowUp size={10} color="currentColor" variant="Bold" />
                  {card.delta}
                </span>
              )}
              <span className="text-xs text-[#667085]">{card.caption}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
