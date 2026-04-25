"use client";

import { Skeleton } from "@mantine/core";
import { FaArrowRightArrowLeft } from "react-icons/fa6";
import { MdOutlineCallReceived, MdOutlineCallMade } from "react-icons/md";
import { GoLock } from "react-icons/go";

import { useTransactionCounts } from "../../hooks/transactions/use-transaction-counts";

type CardConfig = {
  label: string;
  getValue: (counts: {
    all: number;
    withdrawal: number;
    deposit: number;
    pledge: number;
  }) => number;
  bg: string;
  iconColor: string;
  labelColor: string;
  valueColor: string;
  icon: React.ReactNode;
};

const cards: CardConfig[] = [
  {
    label: "Total Transactions",
    getValue: (c) => c.all,
    bg: "from-[#F3E8FF] to-[#E9D5FF] border-[#E9D5FF]",
    iconColor: "#7C3AED",
    labelColor: "text-[#7C3AED]",
    valueColor: "text-[#6D28D9]",
    icon: <FaArrowRightArrowLeft size={16} />,
  },
  {
    label: "Withdrawals",
    getValue: (c) => c.withdrawal,
    bg: "from-[#ECFDF3] to-[#A7F3D0] border-[#A7F3D0]",
    iconColor: "#12B76A",
    labelColor: "text-[#059669]",
    valueColor: "text-[#047857]",
    icon: <MdOutlineCallMade size={16} />,
  },
  {
    label: "Deposits",
    getValue: (c) => c.deposit,
    bg: "from-[#EFF6FF] to-[#BFDBFE] border-[#BFDBFE]",
    iconColor: "#3B82F6",
    labelColor: "text-[#1D4ED8]",
    valueColor: "text-[#1E40AF]",
    icon: <MdOutlineCallReceived size={16} />,
  },
  {
    label: "Pledges",
    getValue: (c) => c.pledge,
    bg: "from-[#FEF6EE] to-[#FED7AA] border-[#FED7AA]",
    iconColor: "#FDB022",
    labelColor: "text-[#EA580C]",
    valueColor: "text-[#C2410C]",
    icon: <GoLock size={16} />,
  },
];

export const TransactionSummaryCards = () => {
  const { counts, isLoading } = useTransactionCounts();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, idx) => (
        <div
          key={idx}
          className={`bg-gradient-to-br ${card.bg} border rounded-xl p-3 flex flex-col gap-4 shadow-sm`}
        >
          <div className="flex items-center justify-between">
            <span
              className="size-8 rounded-full flex items-center justify-center shadow-md"
              style={{ background: "#fff", color: card.iconColor }}
            >
              {card.icon}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className={`text-sm font-medium ${card.labelColor}`}>
              {card.label}
            </span>
            {isLoading ? (
              <Skeleton height={28} width="55%" radius="sm" />
            ) : (
              <span className={`text-xl font-bold ${card.valueColor}`}>
                {card.getValue(counts).toLocaleString()}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
