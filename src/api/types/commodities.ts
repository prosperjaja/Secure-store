import { ReceiptListItem, ReceiptPagination } from "./receipts";

export interface ClientCommodity {
  id: string;
  name: string;
  totalQuantity: number;
  availableQuantity: number;
  unit?: string;
  iconUrl?: string;
}

export interface CommodityOverview {
  id: string;
  name: string;
  totalQuantity: number;
  availableQuantity: number;
  unit?: string;
}

export interface CommodityReceiptsParams {
  view?: "cards" | "table";
  page?: number | string;
  search?: string;
  limit?: number | string;
}

export type CommodityReceiptsResponse =
  | ReceiptListItem[]
  | { items: ReceiptListItem[]; pagination?: ReceiptPagination };
