"use client";

import { useMemo, useState } from "react";

import {
  AdminWarehouseReceipt,
  WAREHOUSE_RECEIPT_APPROVAL_STATUS_LABELS,
  WAREHOUSE_RECEIPT_STATUS_LABELS,
  WarehouseReceiptApprovalStatus,
  WarehouseReceiptStatus,
} from "../../api/types/admin-warehouses";
import { useWarehouseReceipts } from "../../hooks/admin-warehouses/use-warehouse-receipts";
import { formatDate, formatQty, formatQtyUnit } from "../../lib/format";
import { Column, DataTable } from "../ui/data-table";
import { ClearFilters, FilterMenu } from "../ui/filters";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";

type Props = {
  warehouseId: string;
};

const RECEIPT_STATUS_OPTIONS = [
  { value: "", label: "All" },
  ...Object.entries(WAREHOUSE_RECEIPT_STATUS_LABELS).map(([value, label]) => ({
    value,
    label,
  })),
];

const APPROVAL_STATUS_OPTIONS = [
  { value: "", label: "All" },
  ...Object.entries(WAREHOUSE_RECEIPT_APPROVAL_STATUS_LABELS).map(
    ([value, label]) => ({ value, label })
  ),
];

const PAGE_LIMIT = 10;

const formatWeight = (r: AdminWarehouseReceipt): string => {
  if (typeof r.weightMt === "number") return `${formatQty(r.weightMt)} MT`;
  if (typeof r.quantity === "number") return formatQtyUnit(r.quantity, r.unit);
  return "—";
};

const formatFee = (r: AdminWarehouseReceipt): string => {
  if (typeof r.storageFee !== "number") return "—";
  const currency = r.currency ?? "NGN";
  const symbol =
    currency === "NGN"
      ? "₦"
      : currency === "USD"
      ? "$"
      : currency === "EUR"
      ? "€"
      : currency === "GBP"
      ? "£"
      : "";
  return `${symbol}${formatQty(r.storageFee, 2)}`;
};

const clientName = (r: AdminWarehouseReceipt): string =>
  r.clientName ||
  r.client?.name ||
  [r.client?.firstName, r.client?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim() ||
  "—";

const commodityName = (r: AdminWarehouseReceipt): string =>
  r.commodityName || r.commodity?.name || "—";

const columns: Column<AdminWarehouseReceipt>[] = [
  {
    key: "receipt",
    header: "Receipt",
    cell: (r) => (
      <span className="whitespace-nowrap font-medium text-gray-900 tabular-nums">
        {r.receiptNumber ?? r.id}
      </span>
    ),
  },
  { key: "client", header: "Client", cell: (r) => clientName(r) },
  { key: "commodity", header: "Commodity", cell: (r) => commodityName(r) },
  {
    key: "weight",
    header: "Quantity",
    align: "right",
    className: "whitespace-nowrap",
    cell: (r) => (
      <span className="font-medium text-gray-900">{formatWeight(r)}</span>
    ),
  },
  {
    key: "date",
    header: "Deposited",
    hideOnMobile: true,
    className: "whitespace-nowrap",
    cell: (r) => formatDate(r.depositDate ?? r.createdAt),
  },
  {
    key: "fee",
    header: "Storage fee",
    align: "right",
    className: "whitespace-nowrap",
    hideOnMobile: true,
    cell: (r) => formatFee(r),
  },
  {
    key: "status",
    header: "Status",
    cell: (r) => <StatusBadge status={r.status} />,
  },
  {
    key: "approval",
    header: "Approval",
    hideOnMobile: true,
    cell: (r) =>
      r.approvalStatus ? (
        <StatusBadge status={String(r.approvalStatus)} />
      ) : (
        <span className="text-gray-400">—</span>
      ),
  },
];

export const WarehouseReceiptsTable = ({ warehouseId }: Props) => {
  const [status, setStatus] = useState<WarehouseReceiptStatus | "">("");
  const [approvalStatus, setApprovalStatus] = useState<
    WarehouseReceiptApprovalStatus | ""
  >("");
  const [page, setPage] = useState(1);

  const params = useMemo(
    () => ({
      ...(status ? { status } : {}),
      ...(approvalStatus ? { approvalStatus } : {}),
      page,
      limit: PAGE_LIMIT,
    }),
    [status, approvalStatus, page]
  );

  const receipts = useWarehouseReceipts(warehouseId, params);

  const items = receipts.data?.items ?? [];
  const meta = receipts.data?.meta;
  const hasActiveFilters = Boolean(status || approvalStatus);

  const resetFilters = () => {
    setStatus("");
    setApprovalStatus("");
    setPage(1);
  };

  return (
    // `min-w-0` lets this grid item shrink so the table scrolls inside
    // its own card instead of widening the page.
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-base font-semibold tracking-tight text-gray-900">
            Receipts
          </h2>
          {typeof meta?.total === "number" && (
            <span className="text-sm text-gray-500 tabular-nums">
              {meta.total.toLocaleString()}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterMenu
            label="Status"
            options={RECEIPT_STATUS_OPTIONS}
            value={status}
            onChange={(v) => {
              setStatus(v as WarehouseReceiptStatus | "");
              setPage(1);
            }}
          />
          <FilterMenu
            label="Approval"
            options={APPROVAL_STATUS_OPTIONS}
            value={approvalStatus}
            onChange={(v) => {
              setApprovalStatus(v as WarehouseReceiptApprovalStatus | "");
              setPage(1);
            }}
          />
          {hasActiveFilters && <ClearFilters onClick={resetFilters} />}
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={items}
        getRowId={(r) => r.id}
        loading={receipts.isLoading}
        error={receipts.isError}
        onRetry={() => receipts.refetch()}
        minWidth={640}
        skeletonRows={5}
        empty={
          hasActiveFilters
            ? {
                title: "No receipts match your filters",
                description: "Adjust the filters or clear them.",
                action: (
                  <Button variant="default" size="sm" onClick={resetFilters}>
                    Clear filters
                  </Button>
                ),
              }
            : {
                title: "No receipts yet",
                description:
                  "Receipts issued at this warehouse will appear here.",
              }
        }
        pagination={{
          page,
          totalPages: meta?.totalPages ?? 1,
          total: meta?.total,
          onChange: setPage,
        }}
      />
    </section>
  );
};
