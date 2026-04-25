export type TransactionTypeEnum =
  | "DEPOSIT"
  | "WITHDRAWAL"
  | "LOAN"
  | "PLEDGE"
  | "LIEN"
  | "TRADE"
  | "FEE_PAYMENT"
  | string;

export interface TransactionRow {
  id: string;
  type: string;
  reference?: string;
  status?: string;
  amount: number;
  quantity?: number;
  receiptNumber?: string;
  commodity?: string;
  warehouse?: string;
  date: string;
}

export interface TransactionPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface TransactionListResponse {
  items: TransactionRow[];
  pagination: TransactionPagination;
}

export interface TransactionListParams {
  type?: string;
  page?: number | string;
  from?: string;
  to?: string;
  limit?: number | string;
}

export interface TransactionDetail extends TransactionRow {}
