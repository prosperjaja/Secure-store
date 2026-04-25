"use client";

import { ActivityTrendChart } from "./activity-trend-chart";
import { CommodityBreakdownChart } from "./commodity-breakdown-chart";

export const ClientDashboardCharts = () => {
  return (
    <div className="flex items-center gap-4 h-[350px]">
      <CommodityBreakdownChart />
      <ActivityTrendChart />
    </div>
  );
};
