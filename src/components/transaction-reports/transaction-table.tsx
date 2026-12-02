"use client";

import { ManagerListMeta } from "@/src/api/types/managers";
import { Column, DataTable } from "@/src/components/ui/data-table";
import { StatusBadge } from "@/src/components/ui/status-badge";

interface Transaction {
  id: string;
  transactionId: string;
  status: string;
  clientName: string;
  date: string;
  type: string;
  commodity: string;
  quantity: string;
  receiptId: string;
}

interface TransactionTableProps {
  transactions: Transaction[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  /** True when a search or type tab is narrowing the list. */
  filtered?: boolean;
  meta?: ManagerListMeta;
  page?: number;
  onPageChange?: (page: number) => void;
  onView?: (id: string) => void;
}

const cap = (s: string) =>
  s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : "—";

const columns: Column<Transaction>[] = [
  {
    key: "transaction",
    header: "Transaction",
    cell: (t) => (
      <span className="whitespace-nowrap font-medium text-gray-900 tabular-nums">
        {t.transactionId}
      </span>
    ),
  },
  {
    key: "type",
    header: "Type",
    cell: (t) => cap(t.type),
  },
  {
    key: "client",
    header: "Client",
    cell: (t) => <span className="whitespace-nowrap">{t.clientName}</span>,
  },
  {
    key: "commodity",
    header: "Commodity",
    hideOnMobile: true,
    cell: (t) => t.commodity,
  },
  {
    key: "quantity",
    header: "Quantity",
    align: "right",
    cell: (t) => <span className="whitespace-nowrap">{t.quantity}</span>,
  },
  {
    key: "receipt",
    header: "Receipt",
    hideOnMobile: true,
    cell: (t) => (
      <span className="whitespace-nowrap tabular-nums">{t.receiptId}</span>
    ),
  },
  {
    key: "date",
    header: "Date",
    hideOnMobile: true,
    cell: (t) => <span className="whitespace-nowrap">{t.date}</span>,
  },
  {
    key: "status",
    header: "Status",
    cell: (t) => <StatusBadge status={t.status} />,
  },
];

export const TransactionTable = ({
  transactions,
  loading,
  error,
  onRetry,
  filtered,
  meta,
  page = 1,
  onPageChange,
  onView,
}: TransactionTableProps) => (
  <DataTable
    columns={columns}
    rows={transactions}
    getRowId={(t) => t.id}
    loading={loading}
    error={error}
    onRetry={onRetry}
    onRowClick={onView ? (t) => onView(t.id) : undefined}
    minWidth={600}
    empty={
      filtered
        ? {
            title: "No transactions match",
            description: "Try another type or search term.",
          }
        : {
            title: "No transactions yet",
            description:
              "Deposits, withdrawals and pledges at your warehouses appear here.",
          }
    }
    pagination={
      onPageChange
        ? {
            page,
            totalPages: meta?.totalPages ?? 1,
            total: meta?.total,
            onChange: onPageChange,
          }
        : undefined
    }
  />
);
