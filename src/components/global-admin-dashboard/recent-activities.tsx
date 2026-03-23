"use client";

type ActivityItem = {
  id: string;
  title: string;
  description: string;
  timeAgo: string;
};

const activitiesData: ActivityItem[] = [
  {
    id: "1",
    title: "New tenant onboarded",
    description: "AgriCorp Ltd",
    timeAgo: "15 minutes ago.",
  },
  {
    id: "2",
    title: "User role updated",
    description: "John Doe - Warehouse Manager",
    timeAgo: "5 minutes ago.",
  },
  {
    id: "3",
    title: "Institution suspended",
    description: "FinanceHub Bank",
    timeAgo: "5 minutes ago.",
  },
  {
    id: "4",
    title: "Institution suspended",
    description: "FinanceHub Bank",
    timeAgo: "5 minutes ago.",
  },
];

export const RecentActivities = () => {
  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 h-full">
      <h3 className="text-xs font-semibold text-[#667085] uppercase tracking-wide mb-4">
        Recent Activities
      </h3>

      <div className="flex flex-col gap-4">
        {activitiesData.map((activity) => (
          <div key={activity.id} className="flex items-start justify-between">
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-medium text-[#101828]">
                {activity.title}
              </p>
              <p className="text-xs text-[#667085]">{activity.description}</p>
            </div>
            <p className="text-xs text-[#667085] whitespace-nowrap ml-3">
              {activity.timeAgo}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
