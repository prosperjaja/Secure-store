"use client";

export type TenantRequestTab = "all" | "pending" | "approved";

type TenantRequestTabsProps = {
  activeTab: TenantRequestTab;
  onTabChange: (tab: TenantRequestTab) => void;
  counts: {
    all: number;
    pending: number;
    approved: number;
  };
};

export const TenantRequestTabs = ({
  activeTab,
  onTabChange,
  counts,
}: TenantRequestTabsProps) => {
  const tabs: { key: TenantRequestTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "pending", label: "Pending tenant request", count: counts.pending },
    {
      key: "approved",
      label: "Approved tenant request",
      count: counts.approved,
    },
  ];

  return (
    <div className="flex items-center gap-2">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          onClick={() => onTabChange(tab.key)}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
            activeTab === tab.key
              ? "text-[#4F46E5] bg-white border border-[#D0D5DD] shadow-sm"
              : "text-[#667085] hover:text-[#344054] border border-transparent"
          }`}
        >
          {tab.label} ({tab.count})
        </button>
      ))}
    </div>
  );
};
