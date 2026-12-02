"use client";

import {
  ArrowSwapHorizontal,
  ImportSquare,
  ExportSquare,
  Lock,
} from "iconsax-reactjs";

import { StatCard, StatGrid } from "../ui/stat-card";
import { brand } from "../ui/tokens";
import { useMeTransactionStats } from "../../hooks/me/use-me-transaction-stats";
import { formatQty } from "../../lib/format";

/** Counts from GET /me/transactions/stats. */
export const TransactionSummaryCards = () => {
  const { data, isLoading } = useMeTransactionStats();

  return (
    <StatGrid columns={4}>
      <StatCard
        label="All transactions"
        icon={<ArrowSwapHorizontal size={16} color={brand[700]} />}
        value={formatQty(data?.totalTransactions ?? 0)}
        caption="across your receipts"
        loading={isLoading}
      />
      <StatCard
        label="Deposits"
        icon={<ImportSquare size={16} color={brand[700]} />}
        value={formatQty(data?.deposits ?? 0)}
        caption="commodity brought in"
        loading={isLoading}
      />
      <StatCard
        label="Withdrawals"
        icon={<ExportSquare size={16} color={brand[700]} />}
        value={formatQty(data?.withdrawals ?? 0)}
        caption={
          data?.dispatches
            ? `${formatQty(data.dispatches)} dispatched`
            : "commodity taken out"
        }
        loading={isLoading}
      />
      <StatCard
        label="Pledges"
        icon={<Lock size={16} color={brand[700]} />}
        value={formatQty(data?.pledges ?? 0)}
        caption={
          data?.loans
            ? `plus ${formatQty(data.loans)} earlier loan${data.loans === 1 ? "" : "s"}`
            : "receipts pledged to banks"
        }
        loading={isLoading}
      />
    </StatGrid>
  );
};
