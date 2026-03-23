"use client";

export type LoanStatusTab =
  | "all"
  | "active"
  | "pending"
  | "in_review"
  | "overdue";

type LoanRequestStatusTabsProps = {
  activeTab: LoanStatusTab;
  onTabChange: (tab: LoanStatusTab) => void;
  counts: {
    all: number;
    active: number;
    pending: number;
    in_review: number;
    overdue: number;
  };
};

export const LoanRequestStatusTabs = ({
  activeTab,
  onTabChange,
  counts,
}: LoanRequestStatusTabsProps) => {
  const tabs: { key: LoanStatusTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "active", label: "Active loans", count: counts.active },
    { key: "pending", label: "Pending loans", count: counts.pending },
    { key: "in_review", label: "In Review", count: counts.in_review },
    { key: "overdue", label: "Overdue loans", count: counts.overdue },
  ];

  return (
    <div className="flex items-center gap-2 bg-[#]">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          onClick={() => onTabChange(tab.key)}
          className={`px-4 py-[0.25rem] text-xs font-medium rounded-lg transition-colors cursor-pointer ${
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
