"use client";

import {
  ADMIN_TRANSACTION_TYPE_LABELS,
  AdminTransaction,
  AdminTransactionType,
  transactionClientName,
  transactionCommodityName,
  transactionCounterparty,
  transactionWarehouseLabel,
} from "../../../api/types/admin-transactions";

import { Button } from "../../ui/mantine/button";
import { useDrawerContext } from "../../providers/drawer-provider";
import { TransactionDetailDrawer } from "./transaction-detail-drawer";
import { Column, DataTable } from "../../ui/data-table";
import { BadgeTone, StatusBadge } from "../../ui/status-badge";
import { formatDate, formatQtyUnit } from "../../../lib/format";

type Props = {
  transactions: AdminTransaction[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  page: number;
  totalPages: number;
  total?: number;
  onPageChange: (page: number) => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
};

/** Transaction kind is not a status, so it gets a fixed, quiet tone. */
const TYPE_TONE: Record<string, BadgeTone> = {
  DEPOSIT: "success",
  WITHDRAWAL: "neutral",
  LOAN: "financed",
  TRADE: "info",
};

const columns: Column<AdminTransaction>[] = [
  {
    key: "reference",
    header: "Reference",
    className: "whitespace-nowrap",
    cell: (t) => (
      <span className="font-medium text-gray-900 tabular-nums">
        {t.reference ?? t.id}
      </span>
    ),
  },
  {
    key: "type",
    header: "Type",
    cell: (t) => {
      const key = String(t.type ?? "").toUpperCase();
      return (
        <StatusBadge
          tone={TYPE_TONE[key] ?? "neutral"}
          label={
            ADMIN_TRANSACTION_TYPE_LABELS[key as AdminTransactionType] ??
            (key || "—")
          }
        />
      );
    },
  },
  {
    key: "client",
    header: "Client",
    className: "whitespace-nowrap",
    cell: (t) => {
      const counterparty = transactionCounterparty(t);
      return (
        <span className="flex flex-col">
          <span className="text-gray-900">{transactionClientName(t)}</span>
          {counterparty !== "—" && (
            <span className="text-xs text-gray-500">with {counterparty}</span>
          )}
        </span>
      );
    },
  },
  {
    key: "commodity",
    header: "Commodity",
    className: "whitespace-nowrap",
    cell: (t) => (
      <span className="flex flex-col">
        <span className="text-gray-900">{transactionCommodityName(t)}</span>
        {t.receiptNumber && (
          <span className="text-xs text-gray-500 tabular-nums">
            {t.receiptNumber}
          </span>
        )}
      </span>
    ),
  },
  {
    key: "warehouse",
    header: "Warehouse",
    hideOnMobile: true,
    className: "whitespace-nowrap",
    cell: (t) => transactionWarehouseLabel(t),
  },
  {
    key: "quantity",
    header: "Quantity",
    align: "right",
    cell: (t) => (
      <span className="font-medium text-gray-900">
        {typeof t.quantity === "string" && Number.isNaN(Number(t.quantity))
          ? t.quantity
          : formatQtyUnit(t.quantity, t.unit)}
      </span>
    ),
  },
  {
    key: "date",
    header: "Date",
    hideOnMobile: true,
    className: "whitespace-nowrap",
    cell: (t) => formatDate(t.date),
  },
  {
    key: "status",
    header: "Status",
    cell: (t) =>
      t.status ? (
        <StatusBadge status={String(t.status)} />
      ) : (
        <span className="text-gray-400">—</span>
      ),
  },
];

export const AdminTransactionTable = ({
  transactions,
  isLoading,
  isError,
  onRetry,
  page,
  totalPages,
  total,
  onPageChange,
  hasActiveFilters,
  onClearFilters,
}: Props) => {
  const { openDrawer, closeDrawer } = useDrawerContext();
  const openDetail = (t: AdminTransaction) =>
    t.type &&
    openDrawer({
      title: "Transaction details",
      component: (
        <TransactionDetailDrawer
          type={String(t.type).toUpperCase()}
          id={t.id}
          onClose={closeDrawer}
        />
      ),
      size: "md",
    });
  return (
    <DataTable
      columns={columns}
      rows={transactions}
      getRowId={(t) => t.id}
      onRowClick={openDetail}
      loading={isLoading}
      error={isError}
      onRetry={onRetry}
      minWidth={960}
      empty={
        hasActiveFilters
          ? {
              title: "No transactions match these filters",
              description:
                "Try a different type, warehouse, date range or search.",
              action: (
                <Button variant="default" size="sm" onClick={onClearFilters}>
                  Clear filters
                </Button>
              ),
            }
          : {
              title: "No transactions yet",
              description:
                "Deposits, withdrawals, loans and trades appear here as they happen.",
            }
      }
      pagination={{ page, totalPages, total, onChange: onPageChange }}
    />
  );
};
