"use client";

import { Skeleton } from "@mantine/core";
import {
  CloseCircle,
  DocumentText,
  Receipt1,
  TickCircle,
} from "iconsax-reactjs";

import {
  AdminReceiptListStats,
  AdminReceiptStatsResponse,
} from "../../../api/types/admin-receipts";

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
  emerald: {
    accent:
      "bg-gradient-to-r from-[#10B981] via-[#34D399] to-[#059669] opacity-90",
    iconBg: "bg-[#ECFDF5]",
    iconColor: "#047857",
  },
  blue: {
    accent:
      "bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#1D4ED8] opacity-90",
    iconBg: "bg-[#EFF6FF]",
    iconColor: "#1D4ED8",
  },
  rose: {
    accent:
      "bg-gradient-to-r from-[#F43F5E] via-[#FB7185] to-[#E11D48] opacity-90",
    iconBg: "bg-[#FFF1F2]",
    iconColor: "#E11D48",
  },
};

type Props = {
  /**
   * Preferred — the dedicated `/admin/receipts/stats` payload. Each card
   * binds to a single field; SPLIT internal nodes are already excluded
   * server-side.
   */
  stats?: AdminReceiptStatsResponse;
  /**
   * Legacy fallback — the inline `stats` field on the list response, kept
   * so the cards still render numbers if the dedicated endpoint hasn't
   * been wired yet or is temporarily failing.
   */
  legacyStats?: AdminReceiptListStats;
  pendingCount?: number;
  isLoading: boolean;
};

const formatValue = (n?: number) =>
  typeof n === "number" ? n.toLocaleString() : "—";

export const ReceiptOverviewCards = ({
  stats,
  legacyStats,
  pendingCount,
  isLoading,
}: Props) => {
  // Prefer the dedicated stats endpoint; fall back to the legacy inline
  // numbers so the cards never blank out during an endpoint outage.
  const legacyPendingRejected =
    typeof legacyStats?.pending === "number" ||
    typeof legacyStats?.rejected === "number" ||
    typeof pendingCount === "number"
      ? (legacyStats?.pending ?? pendingCount ?? 0) +
        (legacyStats?.rejected ?? 0)
      : undefined;

  const cards = [
    {
      title: "TOTAL RECEIPTS",
      value: stats?.totalReceipts ?? legacyStats?.total,
      caption: "all receipts in your tenant",
      icon: Receipt1,
      tone: TONES.indigo,
    },
    {
      title: "ACTIVE RECEIPTS",
      value: stats?.activeReceipts ?? legacyStats?.active,
      caption: "currently held and active",
      icon: DocumentText,
      tone: TONES.emerald,
    },
    {
      title: "APPROVED RECEIPTS",
      value: stats?.approvedReceipts ?? legacyStats?.approved,
      caption: "approved by you or another admin",
      icon: TickCircle,
      tone: TONES.blue,
    },
    {
      title: "PENDING / REJECTED",
      value: stats?.pendingOrRejected ?? legacyPendingRejected,
      caption: "awaiting decision or rejected",
      icon: CloseCircle,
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
                  {formatValue(card.value)}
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
