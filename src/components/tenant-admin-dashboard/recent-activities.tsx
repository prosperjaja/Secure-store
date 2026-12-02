"use client";

import { Skeleton } from "@mantine/core";
import { ArrowRight2 } from "iconsax-reactjs";
import { useRouter } from "next/navigation";

import {
  AdminTransaction,
  transactionClientName,
  transactionCommodityName,
  transactionWarehouseLabel,
} from "../../api/types/admin-transactions";
import { useAdminTransactions } from "../../hooks/admin-transactions/use-admin-transactions";
import { formatDate, formatQtyUnit } from "../../lib/format";
import { EmptyState } from "../shared/empty-state";
import { Button } from "../ui/mantine/button";
import { Card } from "../ui/page";
import { StatusBadge } from "../ui/status-badge";
import { gray } from "../ui/tokens";

const TYPE_LABELS: Record<string, string> = {
  DEPOSIT: "Deposit",
  WITHDRAWAL: "Withdrawal",
  LOAN: "Loan",
  TRADE: "Trade",
};

const formatRelative = (iso?: string | null): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const min = Math.floor((Date.now() - d.getTime()) / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  return formatDate(d);
};

/**
 * Latest tenant-wide transactions (deposits, withdrawals, loans, trades).
 * Pending approvals have their own queue above, so this stays a plain feed.
 */
export const RecentActivities = () => {
  const router = useRouter();
  const transactions = useAdminTransactions({ page: 1, limit: 5 });
  const items = transactions.data?.items ?? [];
  const open = () => router.push("/transaction-reports");

  return (
    <Card
      flush
      title="Recent transactions"
      description="The latest movements across your warehouses"
      actions={
        <Button
          variant="subtle"
          size="sm"
          onClick={open}
          rightSection={<ArrowRight2 size={14} color={gray[500]} />}
        >
          All transactions
        </Button>
      }
      className="h-full"
    >
      {transactions.isLoading ? (
        <ul className="divide-y divide-gray-100">
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i} className="flex flex-col gap-2 px-5 py-3.5">
              <Skeleton height={12} width="60%" />
              <Skeleton height={10} width="40%" />
            </li>
          ))}
        </ul>
      ) : transactions.isError ? (
        <EmptyState
          tone="error"
          compact
          title="Couldn't load transactions"
          description="Something went wrong talking to the server."
          action={
            <button
              type="button"
              onClick={() => transactions.refetch()}
              className="text-sm font-medium text-brand-700 hover:underline"
            >
              Try again
            </button>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          compact
          title="No transactions yet"
          description="Deposits, withdrawals, loans and trades will show up here."
        />
      ) : (
        <ul className="divide-y divide-gray-100">
          {items.map((t: AdminTransaction) => {
            const type = String(t.type ?? "").toUpperCase();
            const warehouse = transactionWarehouseLabel(t);
            const commodity = transactionCommodityName(t);
            const qty = formatQtyUnit(t.quantity, t.unit);
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={open}
                  className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-gray-50"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-sm text-gray-900">
                      <span className="font-medium">
                        {TYPE_LABELS[type] ?? "Transaction"}
                      </span>{" "}
                      <span className="text-gray-500">by</span>{" "}
                      {transactionClientName(t)}
                    </span>
                    <span className="truncate text-xs text-gray-500">
                      {[
                        commodity !== "—" ? commodity : null,
                        qty !== "—" ? qty : null,
                        warehouse !== "—" ? warehouse : t.reference,
                        formatRelative(t.date),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </div>
                  {t.status && <StatusBadge status={t.status} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
};
