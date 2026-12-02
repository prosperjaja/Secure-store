"use client";

import { Receipt } from "@/src/types/receipt";
import { ManagerListMeta } from "@/src/api/types/managers";
import { Column, DataTable } from "../ui/data-table";
import { StatusBadge } from "../ui/status-badge";
import { formatQty } from "../../lib/format";

interface ReceiptsTableProps {
  receipts: Receipt[];
  /** Raw receipt UUIDs, aligned by index with `receipts` (for detail view). */
  rowIds?: string[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  /** True when a search is narrowing the list. */
  filtered?: boolean;
  meta?: ManagerListMeta;
  page?: number;
  onPageChange?: (page: number) => void;
  onView?: (receiptId: string) => void;
}

type Row = Receipt & { rowId?: string; key: string };

const columns: Column<Row>[] = [
  {
    key: "receipt",
    header: "Receipt",
    cell: (r) => (
      <span className="whitespace-nowrap font-medium text-gray-900 tabular-nums">
        {r.id}
      </span>
    ),
  },
  {
    key: "commodity",
    header: "Commodity",
    hideOnMobile: true,
    cell: (r) => r.commodity,
  },
  {
    key: "quantity",
    header: "Quantity",
    align: "right",
    cell: (r) => formatQty(r.quantity),
  },
  {
    key: "netWeight",
    header: "Net weight",
    align: "right",
    hideOnMobile: true,
    cell: (r) => <span className="whitespace-nowrap">{r.netWeight}</span>,
  },
  {
    key: "grade",
    header: "Grade",
    hideOnMobile: true,
    cell: (r) => (r.grade ? r.grade : "—"),
  },
  {
    key: "date",
    header: "Issued",
    hideOnMobile: true,
    cell: (r) => <span className="whitespace-nowrap">{r.dateIssued}</span>,
  },
  {
    key: "status",
    header: "Status",
    cell: (r) => <StatusBadge status={r.status} />,
  },
];

export const ReceiptsTable = ({
  receipts,
  rowIds,
  loading,
  error,
  onRetry,
  filtered,
  meta,
  page = 1,
  onPageChange,
  onView,
}: ReceiptsTableProps) => {
  const rows: Row[] = receipts.map((r, idx) => ({
    ...r,
    rowId: rowIds?.[idx],
    key: rowIds?.[idx] ?? `${r.id}-${idx}`,
  }));

  return (
    <DataTable
      columns={columns}
      rows={rows}
      getRowId={(r) => r.key}
      loading={loading}
      error={error}
      onRetry={onRetry}
      onRowClick={
        onView
          ? (r) => {
              if (r.rowId) onView(r.rowId);
            }
          : undefined
      }
      minWidth={560}
      empty={
        filtered
          ? {
              title: "No receipts match this search",
              description: "Try a different receipt number or commodity.",
            }
          : {
              title: "No receipts yet",
              description:
                "Receipts appear here once a deposit is registered for this client.",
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
};
