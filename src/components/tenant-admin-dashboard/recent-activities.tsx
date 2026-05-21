"use client";

import { useMemo } from "react";
import { Skeleton } from "@mantine/core";
import {
  ArrowRight2,
  Bank,
  Box1,
  BoxAdd,
  Coin,
  Flash,
  Receipt1,
  ReceiptText,
  Refresh,
  Warning2,
} from "iconsax-reactjs";
import { useRouter } from "next/navigation";

import {
  AdminReceipt,
  receiptClientName,
  receiptCommodityName,
  receiptWarehouseName,
} from "../../api/types/admin-receipts";
import {
  AdminTransaction,
  transactionClientName,
  transactionWarehouseLabel,
} from "../../api/types/admin-transactions";
import { useAdminTransactions } from "../../hooks/admin-transactions/use-admin-transactions";
import { usePendingApprovals } from "../../hooks/admin-receipts/use-pending-approvals";

const MAX_ITEMS = 6;

type ActivityItem = {
  id: string;
  kind: "transaction" | "approval";
  title: React.ReactNode;
  subtitle: string;
  timestamp: string;
  tone: { bg: string; color: string };
  icon: React.ReactNode;
  onClick: () => void;
};

const TXN_TONES: Record<
  string,
  { bg: string; color: string; icon: React.ReactNode }
> = {
  DEPOSIT: {
    bg: "bg-[#ECFDF3]",
    color: "#067647",
    icon: <BoxAdd size={16} color="#067647" variant="Bold" />,
  },
  WITHDRAWAL: {
    bg: "bg-[#FEF3F2]",
    color: "#B42318",
    icon: <Coin size={16} color="#B42318" variant="Bold" />,
  },
  LOAN: {
    bg: "bg-[#FFFAEB]",
    color: "#B54708",
    icon: <Bank size={16} color="#B54708" variant="Bold" />,
  },
  TRADE: {
    bg: "bg-[#F4F3FF]",
    color: "#5925DC",
    icon: <Flash size={16} color="#5925DC" variant="Bold" />,
  },
};

const APPROVAL_TONE = {
  bg: "bg-[#EFF8FF]",
  color: "#175CD3",
  icon: <ReceiptText size={16} color="#175CD3" variant="Bold" />,
};

const formatRelative = (iso?: string): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const diffMs = Date.now() - d.getTime();
  const sec = Math.max(1, Math.floor(diffMs / 1000));
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const txnTimestamp = (t: AdminTransaction): string => t.date ?? "";

const receiptTimestamp = (r: AdminReceipt): string =>
  r.createdAt ?? r.depositDate ?? r.updatedAt ?? r.dateIssued ?? "";

const transactionToActivity = (
  t: AdminTransaction,
  onClick: () => void
): ActivityItem => {
  const typeKey = String(t.type ?? "").toUpperCase();
  const tone = TXN_TONES[typeKey] ?? {
    bg: "bg-[#F2F4F7]",
    color: "#475467",
    icon: <Box1 size={16} color="#475467" variant="Bold" />,
  };
  const label =
    typeKey === "DEPOSIT"
      ? "Deposit"
      : typeKey === "WITHDRAWAL"
      ? "Withdrawal"
      : typeKey === "LOAN"
      ? "Loan"
      : typeKey === "TRADE"
      ? "Trade"
      : "Transaction";
  const client = transactionClientName(t);
  const warehouse = transactionWarehouseLabel(t);
  return {
    id: `txn-${t.id}`,
    kind: "transaction",
    title: (
      <>
        <span className="font-semibold">{label}</span> by{" "}
        <span className="font-semibold">{client}</span>
      </>
    ),
    subtitle: warehouse !== "—" ? warehouse : t.reference ?? t.id,
    timestamp: txnTimestamp(t),
    tone: { bg: tone.bg, color: tone.color },
    icon: tone.icon,
    onClick,
  };
};

const receiptToActivity = (
  r: AdminReceipt,
  onClick: () => void
): ActivityItem => {
  const commodity = receiptCommodityName(r);
  const client = receiptClientName(r);
  const warehouse = receiptWarehouseName(r);
  return {
    id: `rcp-${r.id}`,
    kind: "approval",
    title: (
      <>
        <span className="font-semibold">{commodity}</span> receipt awaiting
        approval
      </>
    ),
    subtitle: `${client}${warehouse !== "—" ? ` · ${warehouse}` : ""}`,
    timestamp: receiptTimestamp(r),
    tone: { bg: APPROVAL_TONE.bg, color: APPROVAL_TONE.color },
    icon: APPROVAL_TONE.icon,
    onClick,
  };
};

export const RecentActivities = () => {
  const router = useRouter();

  const transactions = useAdminTransactions({ page: 1, limit: 5 });
  const approvals = usePendingApprovals();

  const items: ActivityItem[] = useMemo(() => {
    const txnItems = (transactions.data?.items ?? []).map((t) =>
      transactionToActivity(t, () => router.push("/transaction-reports"))
    );
    const apprItems = (approvals.data ?? []).map((r) =>
      receiptToActivity(r, () => router.push("/receipt-management"))
    );
    const merged = [...txnItems, ...apprItems];
    // Sort by timestamp desc; missing timestamps go to the end.
    merged.sort((a, b) => {
      const at = a.timestamp ? new Date(a.timestamp).getTime() : 0;
      const bt = b.timestamp ? new Date(b.timestamp).getTime() : 0;
      return bt - at;
    });
    return merged.slice(0, MAX_ITEMS);
  }, [transactions.data, approvals.data, router]);

  const isLoading = transactions.isLoading || approvals.isLoading;
  const isError = transactions.isError && approvals.isError;
  const isAnyError = transactions.isError || approvals.isError;
  const isFetching = transactions.isFetching || approvals.isFetching;

  const handleRetry = () => {
    if (transactions.isError) transactions.refetch();
    if (approvals.isError) approvals.refetch();
  };

  return (
    <div className="w-full h-full min-h-[280px] bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 px-4 py-3 border-b border-gray-100 bg-[#FBFAFF]/70 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#F4F3FF] text-[#5925DC]">
            <Receipt1 size={14} color="currentColor" variant="Bold" />
          </span>
          <h3 className="text-sm font-semibold text-[#101828]">
            Recent Activities
          </h3>
        </div>
        {approvals.data && approvals.data.length > 0 && (
          <button
            type="button"
            onClick={() => router.push("/receipt-management")}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold bg-[#FFFAEB] text-[#B54708] ring-1 ring-inset ring-[#FEDF89] hover:bg-[#FEF3C7] cursor-pointer transition-colors"
          >
            {approvals.data.length} pending
            <ArrowRight2 size={10} color="#B54708" />
          </button>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <ListSkeleton />
        ) : isError ? (
          <div className="p-4">
            <ErrorPanel onRetry={handleRetry} isRetrying={isFetching} />
          </div>
        ) : items.length === 0 ? (
          <Empty />
        ) : (
          <ul className="divide-y divide-[#F2F4F7]">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={item.onClick}
                  className="group w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-[#FBFAFF]/60 transition-colors cursor-pointer"
                >
                  <span
                    className={`inline-flex items-center justify-center w-9 h-9 rounded-xl flex-shrink-0 ${item.tone.bg}`}
                  >
                    {item.icon}
                  </span>
                  <div className="flex-1 min-w-0 flex flex-col leading-tight gap-0.5">
                    <span className="text-sm text-[#101828]">{item.title}</span>
                    <span className="text-xs text-[#667085] truncate">
                      {item.subtitle}
                    </span>
                    <span className="text-[11px] text-[#98A2B3]">
                      {formatRelative(item.timestamp)}
                    </span>
                  </div>
                  <ArrowRight2
                    size={14}
                    color="#98A2B3"
                    className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-1"
                  />
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Banner: at least one source failed but we still have data */}
        {isAnyError && !isError && items.length > 0 && (
          <div className="px-4 py-2 border-t border-[#FECDCA] bg-[#FEF3F2] text-[11px] text-[#B42318] flex items-center gap-2">
            <Warning2 size={12} color="#B42318" variant="Bold" />
            Some activities couldn&apos;t be loaded.{" "}
            <button
              type="button"
              onClick={handleRetry}
              className="font-bold underline cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const ListSkeleton = () => (
  <ul className="divide-y divide-[#F2F4F7]">
    {Array.from({ length: 4 }).map((_, i) => (
      <li key={i} className="px-4 py-3 flex items-start gap-3">
        <Skeleton height={36} width={36} radius="md" />
        <div className="flex-1 flex flex-col gap-1.5">
          <Skeleton height={12} width="80%" />
          <Skeleton height={10} width="55%" />
          <Skeleton height={10} width="30%" />
        </div>
      </li>
    ))}
  </ul>
);

const ErrorPanel = ({
  onRetry,
  isRetrying,
}: {
  onRetry: () => void;
  isRetrying: boolean;
}) => (
  <div className="flex items-center gap-3 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-3 py-2.5">
    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white text-[#B42318]">
      <Warning2 size={14} color="currentColor" variant="Bold" />
    </span>
    <div className="flex-1 flex flex-col">
      <span className="text-xs font-semibold text-[#B42318]">
        Couldn&apos;t load activities
      </span>
    </div>
    <button
      type="button"
      onClick={onRetry}
      disabled={isRetrying}
      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold text-[#B42318] bg-white ring-1 ring-inset ring-[#FECDCA] hover:bg-[#FEF3F2] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
    >
      <Refresh
        size={10}
        color="currentColor"
        className={isRetrying ? "animate-spin" : undefined}
      />
      {isRetrying ? "Retrying" : "Retry"}
    </button>
  </div>
);

const Empty = () => (
  <div className="flex flex-col items-center text-center gap-2 p-8">
    <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#ECFDF3] text-[#067647]">
      <Receipt1 size={16} color="currentColor" variant="Bold" />
    </span>
    <p className="text-sm font-semibold text-[#101828]">All quiet</p>
    <p className="text-xs text-[#667085] max-w-[220px]">
      No recent transactions or pending approvals.
    </p>
  </div>
);
