"use client";

import { ManagerListMeta } from "@/src/api/types/managers";
import { WmClientTransaction } from "@/src/api/types/wm";
import { Column, DataTable } from "../ui/data-table";
import { StatusBadge } from "../ui/status-badge";
import { formatDate, formatQtyUnit } from "../../lib/format";

interface TransactionsTableProps {
  transactions: WmClientTransaction[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  /** True when a type filter is narrowing the list. */
  filtered?: boolean;
  meta?: ManagerListMeta;
  page?: number;
  onPageChange?: (page: number) => void;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

const columns: Column<WmClientTransaction>[] = [
  {
    key: "type",
    header: "Type",
    cell: (t) => {
      const type = (t.type ?? "").toString();
      return (
        <span className="font-medium text-gray-900">
          {type ? cap(type) : "—"}
        </span>
      );
    },
  },
  {
    key: "reference",
    header: "Reference",
    cell: (t) => (
      <span className="whitespace-nowrap tabular-nums">
        {t.reference ?? t.receiptNumber ?? t.receiptId ?? "—"}
      </span>
    ),
  },
  {
    key: "commodity",
    header: "Commodity",
    hideOnMobile: true,
    cell: (t) => t.commodity ?? "—",
  },
  {
    key: "quantity",
    header: "Quantity",
    align: "right",
    cell: (t) => (
      <span className="whitespace-nowrap">
        {formatQtyUnit(t.quantity, t.unit)}
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    cell: (t) => <StatusBadge status={t.status} />,
  },
  {
    key: "date",
    header: "Date",
    hideOnMobile: true,
    cell: (t) => (
      <span className="whitespace-nowrap">
        {formatDate(t.createdAt ?? t.date)}
      </span>
    ),
  },
];

export const TransactionsTable = ({
  transactions,
  loading,
  error,
  onRetry,
  filtered,
  meta,
  page = 1,
  onPageChange,
}: TransactionsTableProps) => (
  <DataTable
    columns={columns}
    rows={transactions}
    getRowId={(t) => t.id}
    loading={loading}
    error={error}
    onRetry={onRetry}
    minWidth={560}
    empty={
      filtered
        ? {
            title: "No transactions of this type",
            description: "Pick another type to see more activity.",
          }
        : {
            title: "No transactions yet",
            description:
              "Deposits, withdrawals, loans and trades for this client appear here.",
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
