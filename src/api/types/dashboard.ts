export interface DashboardSummary {
  totalVolume: number;
  activeReceipts: number;
  totalValue: number;
}

export interface CommodityBreakdownItem {
  commodityName: string;
  percentage: number;
}

export type CommodityBreakdownResponse = CommodityBreakdownItem[];

export interface ActivityTrendPoint {
  date: string;
  activityCount: number;
}

export type ActivityTrendResponse = ActivityTrendPoint[];

export type ActivityTrendRange = "1Y" | "6M" | "3M" | "1M";
export type CommodityBreakdownPeriod = "this_month" | "this_year";
