export interface ApiResponse<T> {
  status: true;
  statusCode: number;
  responseCode: string;
  responseMessage: string;
  responseData: T;
}

export interface ApiErrorResponse {
  status: false;
  statusCode: number;
  responseCode: string;
  responseMessage: string;
  responseData?: unknown;
  errors?: Record<string, string[] | string> | string[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type Unit = "KG" | "MT" | "L";

export type WarehouseReceiptStatus =
  | "ACTIVE"
  | "PLEDGED"
  | "LIEN"
  | "WITHDRAWN"
  | "PARTIALLY_WITHDRAWN"
  | "TRADED"
  | "CANCELLED"
  | "EXPIRED";

export type TransactionType =
  | "DEPOSIT"
  | "WITHDRAWAL"
  | "LOAN"
  | "TRADE"
  | "FEE_PAYMENT"
  | "LIEN_PLACED"
  | "LIEN_RELEASED";

export type TransactionStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "COMPLETED"
  | "CANCELLED";

export type WithdrawalStatus =
  | "DRAFT"
  | "PENDING_PAYMENT"
  | "PAID_PENDING_APPROVAL"
  | "APPROVED"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";

export type LoanStatus =
  | "DRAFT"
  | "PENDING"
  | "APPROVED"
  | "DISBURSED"
  | "ACTIVE"
  | "REPAID"
  | "DEFAULTED"
  | "CANCELLED";

export type ReceiptType = "DEPOSIT" | "WITHDRAWAL" | "LOAN" | "TRADE" | "FEE";
