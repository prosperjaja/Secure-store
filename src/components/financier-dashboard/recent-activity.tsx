"use client";

type Activity = {
  id: string;
  title: string;
  description: string;
  timeAgo: string;
};

const activitiesData: Activity[] = [
  {
    id: "1",
    title: "Lien Placed",
    description: "WHR-2024-00234 - Rice Paddy (500 MT)",
    timeAgo: "3 hours",
  },
  {
    id: "2",
    title: "Overdue Alert",
    description: "Loan LR-2024-0089 maturity exceeded",
    timeAgo: "3 hours",
  },
  {
    id: "3",
    title: "Lien Released",
    description: "WHR-2024-00198 - Wheat (300 MT)",
    timeAgo: "3 hours",
  },
  {
    id: "4",
    title: "Loan Reference Added",
    description: "LR-2024-0156 - 45,00,000",
    timeAgo: "3 hours",
  },
];

export const RecentActivity = () => {
  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 h-full w-full">
      <h3 className="text-base font-semibold text-[#101828] mb-4">
        Recent Activity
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
