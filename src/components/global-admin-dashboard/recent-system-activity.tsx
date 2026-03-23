"use client";

type SystemActivity = {
  id: string;
  type: "warning" | "success" | "info";
  title: string;
  description: string;
  timeAgo: string;
};

const systemActivities: SystemActivity[] = [
  {
    id: "1",
    type: "warning",
    title: "High risk activity detected",
    description: "AgriCorp Ltd",
    timeAgo: "15 minutes ago.",
  },
  {
    id: "2",
    type: "success",
    title: "New tenant onboarded",
    description: "John Doe - Warehouse Manager",
    timeAgo: "5 minutes ago.",
  },
  {
    id: "3",
    type: "info",
    title: "Permission updated",
    description: "FinanceHub Bank",
    timeAgo: "5 minutes ago.",
  },
];

const typeBadgeStyles = {
  warning: {
    bg: "#FEF3C7",
    color: "#D97706",
    label: "Warning",
  },
  success: {
    bg: "#D1FAE5",
    color: "#059669",
    label: "Success",
  },
  info: {
    bg: "#E5E7EB",
    color: "#374151",
    label: "Info",
  },
};

export const RecentSystemActivity = () => {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-[#667085] uppercase tracking-wide">
          Recent System Activity
        </h3>
        <button className="text-xs font-medium text-[#344054] border border-[#D0D5DD] rounded-lg px-3 py-1.5 hover:bg-gray-50 cursor-pointer">
          See All
        </button>
      </div>

      <div className="flex flex-col gap-3">
        {systemActivities.map((activity) => {
          const badge = typeBadgeStyles[activity.type];
          return (
            <div
              key={activity.id}
              className="flex items-center gap-3"
            >
              <span
                className="text-xs font-medium px-2.5 py-0.5 rounded-full whitespace-nowrap"
                style={{ backgroundColor: badge.bg, color: badge.color }}
              >
                {badge.label}
              </span>
              <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                <p className="text-sm font-medium text-[#101828]">
                  {activity.title}
                </p>
                <p className="text-xs text-[#667085]">
                  {activity.description}
                </p>
              </div>
              <p className="text-xs text-[#667085] whitespace-nowrap">
                {activity.timeAgo}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
