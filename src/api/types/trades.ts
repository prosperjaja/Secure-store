export interface TradeUserRef {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

/** Either a plain "John Doe" string or a `{ id, firstName, … }` object. */
export type TradeSeller = string | TradeUserRef;
export type TradeBuyer = string | TradeUserRef | null;

export interface TradeListing {
  id: string;
  reference: string;
  receiptNumber: string;
  commodityName: string;
  quantity: number;
  pricePerUnit: number;
  totalPrice: number;
  seller: TradeSeller;
  unit?: string;
  status?: string;
}

/**
 * Pricing is exchange-driven now — the backend stores price 0 on create
 * and a (deferred) settlement webhook carries the real numbers. The client
 * just nominates the receipt to push to the exchange.
 */
export interface CreateTradePayload {
  receiptId: string;
  /** Required when the actor has 2FA on — same pin/otp shape as loans /
   *  withdrawals. WM on-behalf flow omits `pin`. */
  pin?: string;
  otp?: string;
}

export interface CreateTradeResponse {
  id: string;
  reference: string;
  status: string;
  quantity: number;
  pricePerUnit: number;
  totalPrice: number;
  listedReceipt: string;
}

export type SettleTradeResponse = CreateTradeResponse;
export type CancelTradeResponse = CreateTradeResponse;

export interface SettleTradePayload {
  buyerId: string;
}

/** Detail endpoint returns a richer object than the listings endpoint. */
export interface TradeDetailReceipt {
  id: string;
  receiptNumber: string;
  commodity?: string;
  warehouse?: string;
  unit?: string;
}

export interface TradeDetail {
  id: string;
  reference: string;
  status: string;
  quantity: number;
  pricePerUnit: number;
  totalPrice: number;
  createdAt?: string;
  updatedAt?: string;
  settledAt?: string | null;
  buyer?: TradeBuyer;
  seller?: TradeSeller;
  receipt?: TradeDetailReceipt;
}
