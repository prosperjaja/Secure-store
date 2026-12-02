"use client";

import { useRouter } from "next/navigation";

import { AdminWarehouse } from "../../api/types/admin-warehouses";
import { formatDate, formatQty } from "../../lib/format";
import { Column, DataTable } from "../ui/data-table";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";

type Props = {
  warehouses: AdminWarehouse[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  page: number;
  totalPages: number;
  total?: number;
  onPageChange: (page: number) => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  onAdd: () => void;
};

const formatCapacity = (w: AdminWarehouse) =>
  typeof w.capacityMt === "number" && w.capacityMt > 0
    ? `${formatQty(w.capacityMt)} MT`
    : "—";

const columns: Column<AdminWarehouse>[] = [
  {
    key: "name",
    header: "Warehouse",
    cell: (w) => (
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-medium text-gray-900">{w.name}</span>
        <span className="text-xs text-gray-500 tabular-nums">
          {w.code ?? "—"}
        </span>
      </div>
    ),
  },
  {
    key: "location",
    header: "Location",
    cell: (w) => w.location || w.state || w.address || "—",
  },
  {
    key: "capacity",
    header: "Capacity",
    align: "right",
    cell: (w) => formatCapacity(w),
  },
  {
    key: "receipts",
    header: "Receipts",
    align: "right",
    hideOnMobile: true,
    cell: (w) =>
      typeof w._count?.receipts === "number"
        ? formatQty(w._count.receipts)
        : "—",
  },
  {
    key: "registered",
    header: "Registered",
    hideOnMobile: true,
    cell: (w) => formatDate(w.createdAt),
  },
  {
    key: "status",
    header: "Status",
    cell: (w) => <StatusBadge status={w.status} />,
  },
];

export const WarehousesTable = ({
  warehouses,
  isLoading,
  isError,
  onRetry,
  page,
  totalPages,
  total,
  onPageChange,
  hasActiveFilters,
  onClearFilters,
  onAdd,
}: Props) => {
  const router = useRouter();

  return (
    <DataTable
      columns={columns}
      rows={warehouses}
      getRowId={(w) => w.id}
      loading={isLoading}
      error={isError}
      onRetry={onRetry}
      onRowClick={(w) => router.push(`/warehouse-management/${w.id}`)}
      minWidth={560}
      empty={
        hasActiveFilters
          ? {
              title: "No warehouses match your filters",
              description: "Adjust the search or status filter to see more.",
              action: (
                <Button variant="default" size="sm" onClick={onClearFilters}>
                  Clear filters
                </Button>
              ),
            }
          : {
              title: "No warehouses yet",
              description:
                "Add your first warehouse, then assign managers and link commodities to make it deposit-ready.",
              action: (
                <Button variant="primary" size="sm" onClick={onAdd}>
                  Add warehouse
                </Button>
              ),
            }
      }
      pagination={{ page, totalPages, total, onChange: onPageChange }}
    />
  );
};
