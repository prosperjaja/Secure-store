"use client";

import { Buildings2, People, Activity, Chart } from "iconsax-reactjs";

const statsData = [
  {
    title: "TOTAL INSTITUTIONS",
    value: "102",
    subtitle: "+13 registered last 2 months",
    icon: Buildings2,
    iconColor: "#4F46E5",
    iconBg: "#EEF2FF",
  },
  {
    title: "ACTIVE USERS",
    value: "355",
    subtitle: "+13 registered last 2 months",
    icon: People,
    iconColor: "#16A34A",
    iconBg: "#F0FDF4",
  },
  {
    title: "SYSTEM ACTIVITY",
    value: "95.5%",
    subtitle: "Last 2 months",
    icon: Activity,
    iconColor: "#F59E0B",
    iconBg: "#FFFBEB",
  },
  {
    title: "TRADE VOLUME",
    value: "24.8M",
    subtitle: "From last month",
    icon: Chart,
    iconColor: "#16A34A",
    iconBg: "#F0FDF4",
  },
];

export const OverviewStatCards = () => {
  return (
    <div className="grid grid-cols-2 gap-4">
      {statsData.map((stat, idx) => (
        <div
          key={idx}
          className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex items-start justify-between"
        >
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-[#667085] uppercase tracking-wide">
              {stat.title}
            </p>
            <h3 className="text-2xl font-bold text-[#101828]">{stat.value}</h3>
            <p className="text-xs text-[#667085]">{stat.subtitle}</p>
          </div>
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: stat.iconBg }}
          >
            <stat.icon size={20} color={stat.iconColor} variant="Bold" />
          </div>
        </div>
      ))}
    </div>
  );
};
