"use client";

import { useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { useRouter } from "next/navigation";

import { Button } from "../ui/mantine/button";
import { Column, DataTable } from "../ui/data-table";
import { SearchField } from "../ui/filters";
import { StatusBadge } from "../ui/status-badge";
import { useReceipts } from "../../hooks/receipts/use-receipts";
import { ReceiptListItem } from "../../api/types/receipts";
import { formatDate, formatQtyUnit } from "../../lib/format";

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
    cell: (r) => r.commodity ?? r.commodityName ?? "—",
  },
  {
    key: "quantity",
    header: "Quantity",
    align: "right",
    cell: (r) => (
      <span className="font-medium text-gray-900">
        {formatQtyUnit(r.quantity, r.unit ?? r.commodityUnit)}
      </span>
    ),
  },
  {
    key: "date",
    header: "Deposited",
    hideOnMobile: true,
    cell: (r) => formatDate(r.depositDate ?? r.dateOfDeposit ?? r.createdAt),
  },
  {
    key: "status",
    header: "Status",
    cell: (r) => <StatusBadge status={r.status} />,
  },
];

export const ClientDashboardTable = () => {
  const { push } = useRouter();
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const { data, isLoading, isError, refetch } = useReceipts({
    limit: 10,
    search: debouncedSearch || undefined,
  });

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-base font-semibold tracking-tight text-gray-900">
          Recent receipts
        </h2>
        <div className="flex items-center gap-2">
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Search receipts"
            className="flex-1 sm:w-64"
          />
          <Button
            variant="default"
            size="sm"
            className="shrink-0"
            onClick={() => push("/receipt-management")}
          >
            View all
          </Button>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={data?.items?.slice(0, 10)}
        getRowId={(r) => r.id}
        loading={isLoading}
        error={isError}
        onRetry={() => refetch()}
        minWidth={560}
        empty={
          search
            ? {
                title: "No receipts match your search",
                description: "Try a receipt number or commodity name.",
              }
            : {
                title: "No receipts yet",
                description:
                  "Receipts appear here once a warehouse records your deposit.",
              }
        }
      />
    </section>
  );
};
