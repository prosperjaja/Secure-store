import { ReceiptType } from "./common";

export interface ReceiptListItem {
  id: string;
  receiptNumber: string;
  commodityName?: string;
  commodity?: string;
  quantity: number;
  status: string;
  unit?: string;
  warehouse?: string;
  dateOfDeposit?: string;
  expiryDate?: string;
  grade?: string;
}

export interface ReceiptListParams {
  status?: string;
  page?: number | string;
  limit?: number | string;
  search?: string;
}

export type ReceiptListResponse = ReceiptListItem[];

// Alias kept so the richer dashboard/receipts/commodities/withdrawals
// modules can keep referring to "WarehouseReceipt" until the backend
// lands the richer response shape described in the spec.
export type WarehouseReceipt = ReceiptListItem;

export interface ReceiptStats {
  totalIssued: number;
  totalPledged: number;
  totalWithdrawn: number;
}

export interface TransactionReceipt {
  id: string;
  receiptNumber: string;
  type: ReceiptType;
  transactionId: string;
  warehouseReceiptId?: string;
  warehouseId?: string;
  commodityId?: string;
  quantity?: number;
  unit?: string;
  amount: number;
  feeBreakdown?: { label: string; amount: number }[];
  status: "ISSUED" | "VOIDED";
  issuedAt: string;
  pdfUrl?: string;
}
