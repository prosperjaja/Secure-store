"use client";

import { OverviewStatCards } from "./overview-stat-cards";
import { RecentActivities } from "./recent-activities";
import { RecentSystemActivity } from "./recent-system-activity";
import { QuickActions } from "./quick-actions";
import { BottomStatCards } from "./bottom-stat-cards";
import { useAuth } from "../../contexts/auth-context";
import { formatGreeting } from "../../lib/greeting";

export const GlobalAdminDashboard = () => {
  const { user } = useAuth();
  const greeting = formatGreeting(user?.firstName);

  return (
    <div className="flex flex-col h-full p-6 gap-6 overflow-auto bg-[#F9FAFB]">
      <h1 className="text-2xl font-bold text-[#101828]">{greeting}</h1>
      {/* Top Section: Stat Cards + Recent Activities */}
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2">
          <OverviewStatCards />
        </div>
        <div className="col-span-1">
          <RecentActivities />
        </div>
      </div>

      {/* Middle Section: System Activity + Quick Actions */}
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2">
          <RecentSystemActivity />
        </div>
        <div className="col-span-1">
          <QuickActions />
        </div>
      </div>

      {/* Bottom Section: Active Stats */}
      <BottomStatCards />
    </div>
  );
};
