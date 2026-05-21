/**
 * Returned by GET /dashboard/summary. The backend shapes this response by
 * caller role, so fields are optional:
 *   • Client view populates `totalVolume`, `activeReceipts`, `totalValue`.
 *   • Tenant-admin view populates `totalWarehouses`, `totalClients`,
 *     `totalCommodityMt`, `pendingRequests` (and optional deltas).
 * Unknown fields stay accessible via the catch-all index signature.
 */
export interface DashboardSummary {
  // Client-view fields
  totalVolume?: number;
  activeReceipts?: number;
  totalValue?: number;

  // Tenant-admin fields
  totalWarehouses?: number;
  totalClients?: number;
  totalCommodity?: number;
  totalCommodityMt?: number;
  pendingRequests?: number;

  // Optional deltas — e.g. "+13 added this month"
  warehousesDelta?: number;
  clientsDelta?: number;
  commodityDelta?: number;
  pendingRequestsDelta?: number;

  [key: string]: unknown;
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
