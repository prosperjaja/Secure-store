"use client";

import { PersonAvatar } from "../../shared/person-avatar";
import { Button } from "../../ui/mantine/button";
import { Column, DataTable } from "../../ui/data-table";
import { StatusBadge } from "../../ui/status-badge";
import {
  AdminReceipt,
  receiptClientName,
  receiptCommodityName,
  receiptManagerName,
  receiptWarehouseName,
} from "../../../api/types/admin-receipts";
import { formatDate } from "../../../lib/format";

// Re-export so existing imports keep compiling.
export type Receipt = AdminReceipt;

type Props = {
  receipts: AdminReceipt[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  page: number;
  totalPages: number;
  total?: number;
  onPageChange: (page: number) => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  onViewReceipt: (receipt: AdminReceipt) => void;
};

export const ReceiptTable = ({
  receipts,
  isLoading,
  isError,
  onRetry,
  page,
  totalPages,
  total,
  onPageChange,
  hasActiveFilters,
  onClearFilters,
  onViewReceipt,
}: Props) => {
  const columns: Column<AdminReceipt>[] = [
    {
      key: "receipt",
      header: "Receipt",
      className: "whitespace-nowrap",
      cell: (r) => (
        <span className="font-medium text-gray-900 tabular-nums">
          {r.receiptNumber ?? r.id}
        </span>
      ),
    },
    {
      key: "client",
      header: "Client",
      className: "whitespace-nowrap",
      cell: (r) => (
        <span className="text-gray-900">{receiptClientName(r)}</span>
      ),
    },
    {
      key: "commodity",
      header: "Commodity",
      cell: (r) => receiptCommodityName(r),
    },
    {
      key: "warehouse",
      header: "Warehouse",
      hideOnMobile: true,
      className: "whitespace-nowrap",
      cell: (r) => receiptWarehouseName(r),
    },
    {
      key: "manager",
      header: "Manager",
      hideOnMobile: true,
      className: "whitespace-nowrap",
      cell: (r) => (
        <span className="inline-flex min-w-0 items-center gap-2">
          <PersonAvatar
            src={r.manager?.profilePhotoUrl}
            name={receiptManagerName(r)}
            size={24}
          />
          <span className="truncate">{receiptManagerName(r)}</span>
        </span>
      ),
    },
    {
      key: "issued",
      header: "Issued",
      hideOnMobile: true,
      className: "whitespace-nowrap",
      cell: (r) => formatDate(r.dateIssued ?? r.depositDate ?? r.createdAt),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) =>
        r.status ? (
          <StatusBadge status={String(r.status)} />
        ) : (
          <span className="text-gray-400">—</span>
        ),
    },
    {
      key: "approval",
      header: "Approval",
      cell: (r) =>
        r.approvalStatus ? (
          <StatusBadge status={String(r.approvalStatus)} />
        ) : (
          <span className="text-gray-400">—</span>
        ),
    },
    {
      key: "action",
      header: (
        // `relative` keeps the absolutely-positioned sr-only label inside
        // the table's scroll box so it can't widen the page.
        <span className="relative">
          <span className="sr-only">Actions</span>
        </span>
      ),
      align: "right",
      cell: (r) => (
        <Button
          variant="subtle"
          size="xs"
          onClick={(e) => {
            e.stopPropagation();
            onViewReceipt(r);
          }}
          aria-label={`View receipt ${r.receiptNumber ?? r.id}`}
        >
          View
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={receipts}
      getRowId={(r) => r.id}
      loading={isLoading}
      error={isError}
      onRetry={onRetry}
      onRowClick={onViewReceipt}
      minWidth={960}
      empty={
        hasActiveFilters
          ? {
              title: "No receipts match these filters",
              description: "Try a different approval state, status or search.",
              action: (
                <Button variant="default" size="sm" onClick={onClearFilters}>
                  Clear filters
                </Button>
              ),
            }
          : {
              title: "No receipts yet",
              description:
                "Receipts issued across your warehouses will appear here.",
            }
      }
      pagination={{ page, totalPages, total, onChange: onPageChange }}
    />
  );
};
