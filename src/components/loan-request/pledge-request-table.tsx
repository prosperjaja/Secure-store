"use client";

import { Pledge } from "@/src/api/types/collateral";
import { formatDate, formatQtyUnit } from "@/src/lib/format";
import { Column, DataTable, PaginationState } from "../ui/data-table";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";

const formatNaira = (value?: string | null) => {
  const n = Number(value);
  if (!value || Number.isNaN(n)) return "—";
  return `₦${n.toLocaleString()}`;
};

type PledgeRequestTableProps = {
  pledges: Pledge[];
  onReview: (pledge: Pledge) => void;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  empty?: { title: string; description?: string };
  pagination?: PaginationState;
};

export const PledgeRequestTable = ({
  pledges,
  onReview,
  loading,
  error,
  onRetry,
  empty,
  pagination,
}: PledgeRequestTableProps) => {
  const columns: Column<Pledge>[] = [
    {
      key: "receipt",
      header: "Receipt",
      className: "whitespace-nowrap",
      cell: (p) => (
        <div className="flex flex-col">
          <span className="font-medium text-gray-900 tabular-nums">
            {p.receipt.receiptNumber}
          </span>
          <span className="text-xs text-gray-500">
            {p.receipt.commodity}
            {p.receipt.grade ? ` · ${p.receipt.grade}` : ""}
          </span>
        </div>
      ),
    },
    {
      key: "client",
      header: "Client",
      className: "whitespace-nowrap",
      cell: (p) => (
        <div className="flex flex-col">
          <span className="text-gray-900">{p.client.name}</span>
          <span className="text-xs text-gray-500">{p.warehouse.name}</span>
        </div>
      ),
    },
    {
      key: "quantity",
      header: "Quantity",
      align: "right",
      className: "whitespace-nowrap",
      cell: (p) => formatQtyUnit(p.quantity, p.receipt.unit),
    },
    {
      key: "valuation",
      header: "Valuation",
      align: "right",
      className: "whitespace-nowrap",
      cell: (p) => (
        <span className="font-medium text-gray-900">
          {formatNaira(p.valuationAtPledge)}
        </span>
      ),
    },
    {
      key: "requested",
      header: "Requested",
      hideOnMobile: true,
      className: "whitespace-nowrap",
      cell: (p) => (
        <span className="text-gray-500">{formatDate(p.createdAt)}</span>
      ),
    },
    {
      key: "expires",
      header: "Expires",
      hideOnMobile: true,
      className: "whitespace-nowrap",
      cell: (p) => (
        <span className="text-gray-500">{formatDate(p.expiresAt)}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (p) => <StatusBadge status={p.status} />,
    },
    {
      key: "actions",
      header: (
        // `relative` keeps the absolutely-positioned sr-only label inside
        // the table's scroll box so it can't widen the page.
        <span className="relative">
          <span className="sr-only">Actions</span>
        </span>
      ),
      align: "right",
      // `relative` contains the sr-only header so it can't widen the page.
      className: "relative",
      cell: (p) => (
        <Button
          variant={p.status === "PENDING" ? "default" : "subtle"}
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onReview(p);
          }}
        >
          {p.status === "PENDING" ? "Review" : "View"}
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={pledges}
      getRowId={(p) => p.id}
      loading={loading}
      error={error}
      onRetry={onRetry}
      onRowClick={onReview}
      empty={empty}
      pagination={pagination}
      minWidth={720}
    />
  );
};
