export interface EligibleReceipt {
  id: string;
  receiptNumber: string;
  commodity: string;
  availableQuantity: number;
  unit?: string;
  warehouse?: string;
  grade?: string;
}

export interface WithdrawalPrefillReceiptDetails {
  receiptNumber: string;
  commodity: string;
  dateOfDeposit?: string;
  expiryDate?: string;
  grade?: string;
  warehouseLocation?: string;
}

export interface WithdrawalPrefill {
  maxQuantity: number;
  storageFeePerUnit: number;
  receiptDetails: WithdrawalPrefillReceiptDetails;
}

export interface CalculateWithdrawalPayload {
  receiptId: string;
  quantity: number;
}

export type FeeBreakdown =
  | Record<string, number>
  | { label: string; amount: number }[];

export interface CalculateWithdrawalResponse {
  totalFee: number;
  breakdown: FeeBreakdown;
}

export interface CreateWithdrawalPayload {
  receiptId: string;
  quantity: number;
  reason: string;
  plannedDate: string;
}

export interface WithdrawalRecord {
  id: string;
  status: string;
  quantity: number;
}

export type CreateWithdrawalResponse = WithdrawalRecord;
export type ConfirmPaymentResponse = WithdrawalRecord;
export type WithdrawalDetail = WithdrawalRecord;
