"use client";

import { ActivityTrendChart } from "./activity-trend-chart";
import { CommodityBreakdownChart } from "./commodity-breakdown-chart";

export const ClientDashboardCharts = () => {
  return (
    <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
      <CommodityBreakdownChart />
      <ActivityTrendChart />
    </div>
  );
};
