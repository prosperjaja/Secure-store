"use client";

import { Skeleton } from "@mantine/core";
import { useCommodityOverview } from "../../hooks/commodities/use-commodity-overview";
import { formatUnit } from "../request-withdrawal/fee-utils";

interface CommoditySummaryStatsProps {
  commodityId: string | null;
  fallbackUnit?: string;
}

type StatCard = {
  icon: string;
  bgColor: string;
  iconBgColor: string;
  getValue: (o: {
    totalQuantity: number;
    availableQuantity: number;
  }) => number;
  label: string;
  subtext: string;
  withUnit?: boolean;
};

const stats: StatCard[] = [
  {
    icon: "📦",
    bgColor: "bg-[#EFF8FF]",
    iconBgColor: "bg-[#B2DDFF]",
    getValue: (o) => o.totalQuantity,
    label: "Total Volume Held",
    subtext: "Aggregate volume across all receipts",
    withUnit: true,
  },
  {
    icon: "💹",
    bgColor: "bg-[#F0FDF4]",
    iconBgColor: "bg-[#86EFAC]",
    getValue: (o) => o.availableQuantity,
    label: "Available",
    subtext: "Currently free to withdraw or trade",
    withUnit: true,
  },
  {
    icon: "🔒",
    bgColor: "bg-[#FEF2F2]",
    iconBgColor: "bg-[#FECACA]",
    getValue: (o) => Math.max(o.totalQuantity - o.availableQuantity, 0),
    label: "Locked",
    subtext: "Pledged or withdrawn against deposits",
    withUnit: true,
  },
  {
    icon: "📄",
    bgColor: "bg-[#F5F3FF]",
    iconBgColor: "bg-[#DDD6FE]",
    getValue: () => 0,
    label: "Active Receipts",
    subtext: "Backend field pending",
    withUnit: false,
  },
];

export const CommoditySummaryStats = ({
  commodityId,
  fallbackUnit,
}: CommoditySummaryStatsProps) => {
  const { data, isLoading } = useCommodityOverview(commodityId);

  const unitLabel = formatUnit(data?.unit ?? fallbackUnit);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, idx) => (
        <div
          key={idx}
          className={`${stat.bgColor} rounded-xl p-3 flex flex-col gap-3 border border-gray-100`}
        >
          <div className="flex items-start justify-between">
            <div
              className={`${stat.iconBgColor} w-10 h-10 rounded-full flex items-center justify-center text-xl`}
            >
              {stat.icon}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            {isLoading ? (
              <Skeleton height={28} width="55%" radius="sm" />
            ) : (
              <span className="text-2xl font-bold text-[#101828]">
                {(data
                  ? stat.getValue(data)
                  : 0
                ).toLocaleString()}
                {stat.withUnit && unitLabel ? (
                  <span className="text-sm font-medium text-[#667085] ml-1">
                    {unitLabel}
                  </span>
                ) : null}
              </span>
            )}
            <span className="text-sm font-semibold text-[#344054]">
              {stat.label}
            </span>
            <span className="text-xs text-[#667085]">{stat.subtext}</span>
          </div>
        </div>
      ))}
    </div>
  );
};
