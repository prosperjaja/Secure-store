"use client";

import { Skeleton } from "@mantine/core";
import { useReceiptStats } from "../../hooks/receipts/use-receipt-stats";
import { ReceiptStats } from "../../api/types/receipts";

type CardDef = {
  label: string;
  value: (s: ReceiptStats) => number;
  description: string;
  bgColor: string;
  borderColor: string;
  accent: string;
};

const cards: CardDef[] = [
  {
    label: "TOTAL RECEIPTS",
    value: (s) => s.totalIssued ?? 0,
    description: "All receipts issued to your account",
    bgColor: "bg-[#F6FBFF]",
    borderColor: "border-[#E4E2F7]",
    accent: "text-[#101828]",
  },
  {
    label: "ACTIVE",
    value: (s) =>
      Math.max(
        (s.totalIssued ?? 0) - (s.totalPledged ?? 0) - (s.totalWithdrawn ?? 0),
        0
      ),
    description: "Receipts currently available to act on",
    bgColor: "bg-[#F5FFF7]",
    borderColor: "border-[#A4E4C3]",
    accent: "text-[#12B76A]",
  },
  {
    label: "PLEDGED",
    value: (s) => s.totalPledged ?? 0,
    description: "Locked against active loans",
    bgColor: "bg-[#FCFBF5]",
    borderColor: "border-[#E3CB8C]",
    accent: "text-[#B54708]",
  },
  {
    label: "WITHDRAWN",
    value: (s) => s.totalWithdrawn ?? 0,
    description: "Commodities taken out of storage",
    bgColor: "bg-[#F4F2EF]",
    borderColor: "border-[#DFDFE2]",
    accent: "text-[#475467]",
  },
];

export const StatsCards = () => {
  const { data, isLoading } = useReceiptStats();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 bg-white p-2.5 rounded-lg shadow-xs">
      {cards.map((card, idx) => (
        <div
          key={idx}
          className={`${card.bgColor} rounded-xl p-6 flex flex-col gap-2 border ${card.borderColor}`}
        >
          <span className="text-xs font-medium text-[#667085] uppercase tracking-wide">
            {card.label}
          </span>

          {isLoading ? (
            <Skeleton height={28} width="50%" radius="sm" />
          ) : (
            <span className={`text-2xl font-semibold ${card.accent}`}>
              {(data ? card.value(data) : 0).toLocaleString()}
            </span>
          )}

          <p className="text-xs font-medium text-[#667085]">
            {card.description}
          </p>
        </div>
      ))}
    </div>
  );
};
