"use client";

import { DocumentText, Link21 } from "iconsax-reactjs";
import { Button } from "../ui/mantine/button";
import { OverviewStatCards } from "./overview-stat-cards";
import { QuickNavCards } from "./quick-nav-cards";
import { PendingLoanApprovalTable } from "./pending-loan-approval-table";
import { RecentActivity } from "./recent-activity";
import { OverdueLoanSection } from "./overdue-loan-section";
import { PendingRequestsSection } from "./pending-requests-section";
import { useAuth } from "../../contexts/auth-context";
import { formatGreeting } from "../../lib/greeting";

export const FinancierDashboard = () => {
  const { user } = useAuth();
  const greeting = formatGreeting(user?.firstName);

  return (
    <div className="flex flex-col h-full p-6 gap-6 overflow-auto bg-[#F9FAFB]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[#101828]">{greeting}</h1>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            leftSection={<DocumentText size={16} color="#344054" />}
            classNames={{
              root: "!rounded-lg !h-10 !px-4 !border-[#D0D5DD] !text-[#344054] !bg-white hover:!bg-gray-50",
            }}
          >
            View Report
          </Button>
          <Button
            leftSection={<Link21 size={16} color="#fff" />}
            classNames={{
              root: "!bg-[#4F46E5] hover:!bg-[#4338CA] !rounded-lg !h-10 !px-4",
            }}
          >
            New lien operation
          </Button>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <OverviewStatCards />

      {/* Quick Navigation Cards */}
      <QuickNavCards />

      {/* Pending Loan Approval + Recent Activity */}
      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">
          <PendingLoanApprovalTable />
        </div>
        <div className="col-span-1">
          <RecentActivity />
        </div>
      </div>

      {/* Overdue Loan Section */}
      <OverdueLoanSection />

      {/* Pending Requests */}
      <PendingRequestsSection />
    </div>
  );
};
