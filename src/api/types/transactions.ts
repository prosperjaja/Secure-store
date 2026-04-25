import { Paginated, TransactionStatus, TransactionType } from "./common";

export interface TransactionRow {
  id: string;
  transactionNumber: string;
  type: TransactionType;
  status: TransactionStatus;
  amount: number;
  referenceId?: string;
  initiatedAt: string;
  completedAt?: string;
  description?: string;
}

export interface TransactionListParams {
  type?: TransactionType | "all";
  status?: TransactionStatus | "all";
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
  search?: string;
}

export type TransactionListResponse = Paginated<TransactionRow>;
