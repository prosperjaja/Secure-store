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

/**
 * Backend `commodity-breakdown` returns the raw inventory per commodity —
 * percentages are computed FE-side off the full set. `quantity` ships as
 * a string ("2075") on the wire; older shapes used a number, so we accept
 * both. Legacy `{ commodityName, percentage }` fields are kept for
 * tolerance with any pre-migration fixture.
 */
export interface CommodityBreakdownItem {
  /** Rows are per commodity; names can repeat across units (batch 2D). */
  commodityId?: string;
  name?: string;
  quantity?: number | string;
  unit?: string;
  /** Legacy / pre-migration. */
  commodityName?: string;
  percentage?: number;
}

export type CommodityBreakdownResponse = CommodityBreakdownItem[];

export interface ActivityTrendPoint {
  date: string;
  activityCount: number;
}

export type ActivityTrendResponse = ActivityTrendPoint[];

export type ActivityTrendRange = "1Y" | "6M" | "3M" | "1M";
export type CommodityBreakdownPeriod = "this_month" | "this_year";

/** A warehouse or commodity named in what setup is missing. */
export interface SetupStatusRef {
  id: string;
  name: string;
}

/** One step of `GET /admin/setup-status`: whether it's done and what's
 *  missing, which depends on the step. */
export type SetupStatusItem =
  | {
      key: "warehouses";
      done: boolean;
      /** Active warehouses. */
      active: number;
    }
  | {
      key: "commodities";
      done: boolean;
      total: number;
      withoutGrading: SetupStatusRef[];
    }
  | {
      key: "feePolicies";
      done: boolean;
      /** What a warehouse accepts with no policy pricing it: deposits of
       *  it there are refused. */
      unpriced: {
        warehouseId: string;
        warehouse: string;
        commodityId: string;
        commodity: string;
      }[];
    }
  | {
      key: "paymentAccount";
      done: boolean;
      warehousesWithout: SetupStatusRef[];
    }
  | {
      key: "referencePrices";
      done: boolean;
      /** Commodities with no current price. */
      unpriced: number;
    }
  | {
      key: "managers";
      done: boolean;
      /** Nobody at these can sign in at the desk. */
      warehousesWithoutManagerWithPin: SetupStatusRef[];
    }
  | {
      key: "deskCredentials";
      done: boolean;
      warehousesWithout: SetupStatusRef[];
    };

/** `GET /admin/setup-status` (tenant admins): what the organisation still
 *  has to set up before operations work (R-38). */
export interface SetupStatus {
  complete: boolean;
  items: SetupStatusItem[];
}
