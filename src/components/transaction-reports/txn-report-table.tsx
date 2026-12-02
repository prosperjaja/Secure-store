"use client";

import { useMemo } from "react";

import { useMeTransactions } from "../../hooks/me/use-me-transactions";
import { TransactionType } from "./transaction-tabs";
import { MeTransactionRow, MeTransactionType } from "../../api/types/me";
import { Button } from "../ui/mantine/button";
import { Column, DataTable } from "../ui/data-table";
import { StatusBadge } from "../ui/status-badge";
import { formatDate, formatQtyUnit } from "../../lib/format";

interface TxnReportTableProps {
  filterType?: TransactionType;
  search?: string;
  page: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  /** Detail modal needs both `type` and `id`: the detail endpoint is
   *  GET /me/transactions/:type/:id. */
  onView: (type: MeTransactionType | string, id: string) => void;
}

export const TAB_TO_BACKEND: Record<
  TransactionType,
  MeTransactionType | undefined
> = {
  all: undefined,
  withdrawal: "WITHDRAWAL",
  deposit: "DEPOSIT",
  pledged: "PLEDGE",
  release: "RELEASE",
  trade: "TRADE",
};

const TAB_NOUN: Record<TransactionType, string> = {
  all: "transactions",
  withdrawal: "withdrawals",
  deposit: "deposits",
  pledged: "pledges",
  release: "release requests",
  trade: "trades",
};

const TYPE_LABELS: Record<string, string> = {
  DEPOSIT: "Deposit",
  WITHDRAWAL: "Withdrawal",
  PLEDGE: "Pledge",
  RELEASE: "Release request",
  LOAN: "Loan",
  TRADE: "Trade",
};

/** "Pledge · Harvest Bank", "Trade · Sell". A bank's name stays as it is. */
const typeLine = (t: MeTransactionRow) => {
  const type = String(t.type ?? "").toUpperCase();
  const label = TYPE_LABELS[type] ?? humanize(t.type);
  const who = t.counterparty ? String(t.counterparty) : "";
  const side = who === "SELL" || who === "BUY" ? humanize(who) : who;
  return side ? `${label} · ${side}` : label;
};

const humanize = (raw?: string | null) =>
  (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());

export const TxnReportTable = ({
  filterType = "all",
  search = "",
  page,
  pageSize = 10,
  onPageChange,
  onView,
}: TxnReportTableProps) => {
  const { data, isLoading, isError, refetch } = useMeTransactions({
    type: TAB_TO_BACKEND[filterType],
    search: search.trim() || undefined,
    page,
    limit: pageSize,
  });

  // Server-side search is authoritative for paging; the client-side narrowing
  // keeps results consistent while a new response is in flight.
  const items = useMemo(() => {
    const list = data?.items ?? [];
    if (!search.trim()) return list;
    const q = search.trim().toLowerCase();
    return list.filter((t) =>
      [
        t.id,
        t.reference,
        t.receiptNumber,
        t.commodity,
        t.warehouseName,
        t.counterparty,
        t.type,
        t.status,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q))
    );
  }, [data, search]);

  const meta = data?.meta;

  const columns: Column<MeTransactionRow>[] = [
    {
      key: "reference",
      header: "Reference",
      cell: (t) => (
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-medium text-gray-900 tabular-nums">
            {t.reference ?? t.id}
          </span>
          <span className="text-xs text-gray-500">{typeLine(t)}</span>
        </div>
      ),
    },
    {
      key: "commodity",
      header: "Commodity",
      cell: (t) => t.commodity ?? "—",
    },
    {
      key: "quantity",
      header: "Quantity",
      align: "right",
      cell: (t) => (
        <span className="font-medium text-gray-900">
          {t.quantity == null ? "—" : formatQtyUnit(t.quantity, t.unit)}
        </span>
      ),
    },
    {
      key: "receipt",
      header: "Receipt",
      hideOnMobile: true,
      cell: (t) => (
        <span className="tabular-nums">{t.receiptNumber ?? "—"}</span>
      ),
    },
    {
      key: "date",
      header: "Date",
      hideOnMobile: true,
      cell: (t) => formatDate(t.date),
    },
    {
      key: "status",
      header: "Status",
      cell: (t) => <StatusBadge status={t.status} />,
    },
    {
      key: "action",
      header: "",
      align: "right",
      cell: (t) => (
        <Button
          variant="subtle"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onView(t.type, t.id);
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
      getRowId={(t) => `${t.type}-${t.id}`}
      loading={isLoading}
      error={isError}
      onRetry={() => refetch()}
      onRowClick={(t) => onView(t.type, t.id)}
      skeletonRows={pageSize}
      empty={
        search
          ? {
              title: "No transactions match your search",
              description: "Try a different keyword or clear the search.",
            }
          : {
              title: `No ${TAB_NOUN[filterType]} yet`,
              description:
                "Deposits, withdrawals, pledges and trades on your receipts appear here.",
            }
      }
      pagination={{
        page,
        totalPages: meta?.totalPages ?? 1,
        total: meta?.total,
        onChange: onPageChange,
      }}
    />
  );
};
