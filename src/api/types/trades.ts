import { Unit } from "./common";

export interface TradeListing {
  id: string;
  tradeNumber: string;
  receiptNumber: string;
  commodity: string;
  quantity: number;
  unit: Unit;
  pricePerUnit: number;
  totalAmount: number;
  status: "OPEN" | "PENDING" | "COMPLETED" | "CANCELLED";
  createdAt: string;
}

export interface CreateTradePayload {
  warehouseReceiptId: string;
  quantity: number;
  pricePerUnit: number;
}
