"use client";

import { ReceiptListItem } from "../../api/types/receipts";
import { Column, DataTable } from "../ui/data-table";
import { StatusBadge } from "../ui/status-badge";
import { formatDate, formatQtyUnit } from "../../lib/format";

interface CommodityMgmntTableProps {
  receipts: ReceiptListItem[];
  isLoading: boolean;
  isError: boolean;
  search: string;
  fallbackUnit?: string;
  fallbackCommodityName?: string;
}

export const CommodityMgmntTable = ({
  receipts,
  isLoading,
  isError,
  search,
  fallbackUnit,
  fallbackCommodityName,
}: CommodityMgmntTableProps) => {
  const columns: Column<ReceiptListItem>[] = [
    {
      key: "receipt",
      header: "Receipt",
      cell: (r) => (
        <span className="font-medium text-gray-900 tabular-nums">
          {r.receiptNumber}
        </span>
      ),
    },
    {
      key: "commodity",
      header: "Commodity",
      cell: (r) => (
        <div className="flex flex-col">
          <span>
            {r.commodity ?? r.commodityName ?? fallbackCommodityName ?? "—"}
          </span>
          {r.grade && <span className="text-xs text-gray-500">{r.grade}</span>}
        </div>
      ),
    },
    {
      key: "quantity",
      header: "Quantity",
      align: "right",
      cell: (r) => (
        <span className="font-medium text-gray-900">
          {formatQtyUnit(r.quantity ?? 0, r.unit ?? fallbackUnit)}
        </span>
      ),
    },
    {
      key: "warehouse",
      header: "Warehouse",
      hideOnMobile: true,
      cell: (r) => r.warehouseName ?? r.warehouse ?? "—",
    },
    {
      key: "date",
      header: "Deposited",
      hideOnMobile: true,
      cell: (r) => formatDate(r.dateOfDeposit ?? r.depositDate),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={receipts}
      getRowId={(r) => r.id}
      loading={isLoading}
      error={isError}
      minWidth={560}
      empty={
        search
          ? {
              title: "No receipts match your search",
              description: "Try a different keyword or clear the search.",
            }
          : {
              title: "No receipts yet",
              description:
                "Deposits recorded against this commodity appear here.",
            }
      }
    />
  );
};
