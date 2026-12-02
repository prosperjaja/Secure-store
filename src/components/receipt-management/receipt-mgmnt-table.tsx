"use client";

import { Button } from "../ui/mantine/button";
import { Column, DataTable } from "../ui/data-table";
import { StatusBadge } from "../ui/status-badge";
import { useReceipts } from "../../hooks/receipts/use-receipts";
import { ReceiptListItem } from "../../api/types/receipts";
import { ReceiptTab } from "./search-tabs";
import { formatDate, formatQtyUnit } from "../../lib/format";

interface ReceiptMgmntTableProps {
  tab: ReceiptTab;
  search: string;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onView: (receiptId: string) => void;
}

/**
 * Server-side status filter sent to /receipts?status=…
 *   ALL       → all non-SPLIT receipts (param omitted)
 *   ACTIVE    → status=ACTIVE only
 *   LIENED    → PENDING_APPROVAL + HELD_WITHDRAWAL + HELD_LOAN + HELD_TRADE
 *   CANCELLED → terminal-closed (WITHDRAWN, TRADED_OUT, SEIZED, EXPIRED, CANCELLED)
 * The server returns exactly the rows for the tab.
 */
const TAB_TO_STATUS: Record<ReceiptTab, string | undefined> = {
  all: undefined,
  active: "ACTIVE",
  liened: "LIENED",
  cancelled: "CANCELLED",
};

const TAB_NOUN: Record<ReceiptTab, string> = {
  all: "",
  active: "active ",
  liened: "on-hold ",
  cancelled: "closed ",
};

const humanize = (s?: string | null) =>
  (s ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());

export const ReceiptMgmntTable = ({
  tab,
  search,
  page,
  pageSize,
  onPageChange,
  onView,
}: ReceiptMgmntTableProps) => {
  const { data, isLoading, isError, refetch } = useReceipts({
    status: TAB_TO_STATUS[tab],
    page,
    limit: pageSize,
    search: search || undefined,
  });

  const items = data?.items;
  const pagination = data?.pagination;
  // Without pagination meta, assume another page exists while pages are full.
  const totalPages =
    pagination?.totalPages ??
    ((items?.length ?? 0) === pageSize ? page + 1 : page);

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
      cell: (r) => r.commodityName ?? r.commodity ?? "—",
    },
    {
      key: "quantity",
      header: "Quantity",
      align: "right",
      cell: (r) => (
        <span className="font-medium text-gray-900">
          {formatQtyUnit(r.quantity ?? 0, r.unit ?? r.commodityUnit)}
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
      cell: (r) => formatDate(r.depositDate ?? r.dateOfDeposit ?? r.createdAt),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={r.status} />
          {r.request && (
            <span
              className="text-xs text-gray-500"
              title={r.request.reference ?? undefined}
            >
              {humanize(r.request.kind)}
              {r.request.status ? ` · ${humanize(r.request.status)}` : ""}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "action",
      header: "",
      align: "right",
      cell: (r) => (
        <Button
          variant="subtle"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onView(r.id);
          }}
        >
          View
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={items}
      getRowId={(r) => r.id}
      loading={isLoading}
      error={isError}
      onRetry={() => refetch()}
      onRowClick={(r) => onView(r.id)}
      skeletonRows={pageSize}
      empty={
        search
          ? {
              title: "No receipts match your search",
              description:
                "Try a different keyword or clear the search to see all receipts.",
            }
          : {
              title: `No ${TAB_NOUN[tab]}receipts`,
              description:
                "Receipts appear here once a warehouse records your deposit.",
            }
      }
      pagination={{
        page,
        totalPages,
        total: pagination?.total,
        onChange: onPageChange,
      }}
    />
  );
};
