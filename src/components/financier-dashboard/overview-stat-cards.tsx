"use client";

import { People, Buildings2, ProfileCircle, Link1, Box1 } from "iconsax-reactjs";
import { ArrowUp2, ArrowDown2 } from "iconsax-reactjs";

const statsData = [
  {
    title: "TENANTS",
    value: "2",
    change: "+36%",
    trend: "up" as const,
    icon: People,
  },
  {
    title: "WAREHOUSES",
    value: "10",
    change: "+14%",
    trend: "down" as const,
    icon: Buildings2,
  },
  {
    title: "NO. OF CLIENTS",
    value: "26",
    change: "+14%",
    trend: "down" as const,
    icon: ProfileCircle,
  },
  {
    title: "NO. OF ACTIVE PLEDGES",
    value: "20",
    change: "+14%",
    trend: "down" as const,
    icon: Link1,
  },
  {
    title: "TOTAL LIEN (MT)",
    value: "5000MT",
    change: "+14%",
    trend: "down" as const,
    icon: Box1,
  },
];

export const OverviewStatCards = () => {
  return (
    <div className="grid grid-cols-5 gap-4">
      {statsData.map((stat, idx) => (
        <div
          key={idx}
          className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex flex-col gap-3"
        >
          <p className="text-xs font-medium text-[#667085] uppercase tracking-wide">
            {stat.title}
          </p>
          <div className="flex items-end justify-between">
            <h3 className="text-2xl font-bold text-[#101828]">{stat.value}</h3>
            <div className="flex items-center gap-1">
              <span
                className={`text-xs font-medium ${
                  stat.trend === "up" ? "text-[#16A34A]" : "text-[#DC2626]"
                }`}
              >
                {stat.change}
              </span>
              {stat.trend === "up" ? (
                <ArrowUp2 size={12} color="#16A34A" />
              ) : (
                <ArrowDown2 size={12} color="#DC2626" />
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
