"use client";

export type LoanTopTab = "loan-request" | "release-request";

type LoanRequestTopTabsProps = {
  activeTab: LoanTopTab;
  onTabChange: (tab: LoanTopTab) => void;
};

export const LoanRequestTopTabs = ({
  activeTab,
  onTabChange,
}: LoanRequestTopTabsProps) => {
  const tabs: { key: LoanTopTab; label: string }[] = [
    { key: "loan-request", label: "Loan Request" },
    { key: "release-request", label: "Release Request" },
  ];

  return (
    <div className="flex items-center gap-1 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-1 w-fit">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          onClick={() => onTabChange(tab.key)}
          className={`px-4 py-1 text-sm font-medium rounded-md transition-colors cursor-pointer ${
            activeTab === tab.key
              ? "text-[#4F46E5] bg-white shadow-sm"
              : "text-[#667085] hover:text-[#344054]"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
};
