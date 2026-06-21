"use client";

import { Skeleton, Tooltip } from "@mantine/core";
import {
  ArrowLeft,
  ArrowRight,
  Chart,
  Refresh,
  Warning2,
} from "iconsax-reactjs";

import {
  ADMIN_TRANSACTION_TYPE_LABELS,
  AdminTransaction,
  AdminTransactionType,
  transactionClientName,
  transactionCommodityName,
  transactionCounterparty,
  transactionWarehouseLabel,
} from "../../../api/types/admin-transactions";

type Props = {
  transactions: AdminTransaction[];
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  onRetry: () => void;
  page: number;
  totalPages: number;
  total?: number;
  onPageChange: (page: number) => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
};

const TYPE_TONES: Record<
  string,
  { bg: string; text: string; ring: string; dot: string }
> = {
  DEPOSIT: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#ABEFC6]",
    dot: "bg-[#12B76A]",
  },
  WITHDRAWAL: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#FECDCA]",
    dot: "bg-[#F04438]",
  },
  LOAN: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#FEDF89]",
    dot: "bg-[#F79009]",
  },
  TRADE: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#5925DC]",
    ring: "ring-[#E9D7FE]",
    dot: "bg-[#7a4cff]",
  },
};

// Tone palette covering the full transaction + receipt state machine the
// backend ships across DEPOSIT / WITHDRAWAL / LOAN / TRADE rows. Grouped
// by intent so adding a new state is a one-line tweak.
const TONE_GREEN = {
  bg: "bg-[#ECFDF3]",
  text: "text-[#067647]",
  ring: "ring-[#ABEFC6]",
  dot: "bg-[#12B76A]",
};
const TONE_AMBER = {
  bg: "bg-[#FFFAEB]",
  text: "text-[#B54708]",
  ring: "ring-[#FEDF89]",
  dot: "bg-[#F79009]",
};
const TONE_BLUE = {
  bg: "bg-[#EFF8FF]",
  text: "text-[#175CD3]",
  ring: "ring-[#B2DDFF]",
  dot: "bg-[#175CD3]",
};
const TONE_PURPLE = {
  bg: "bg-[#F4F3FF]",
  text: "text-[#5925DC]",
  ring: "ring-[#E9D7FE]",
  dot: "bg-[#7a4cff]",
};
const TONE_RED = {
  bg: "bg-[#FEF3F2]",
  text: "text-[#B42318]",
  ring: "ring-[#FECDCA]",
  dot: "bg-[#F04438]",
};
const TONE_GREY = {
  bg: "bg-[#F2F4F7]",
  text: "text-[#475467]",
  ring: "ring-[#E4E7EC]",
  dot: "bg-[#98A2B3]",
};

const STATUS_TONES: Record<
  string,
  { bg: string; text: string; ring: string; dot: string }
> = {
  // Healthy / completed
  ACTIVE: TONE_GREEN,
  APPROVED: TONE_GREEN,
  COMPLETED: TONE_GREEN,
  SUCCESS: TONE_GREEN,
  PAID: TONE_GREEN,
  DISPATCHED: TONE_GREEN,
  REPAID: TONE_GREEN,
  TRADED: TONE_GREEN,

  // Awaiting someone's action
  PENDING: TONE_AMBER,
  PENDING_APPROVAL: TONE_AMBER,
  PENDING_PAYMENT: TONE_AMBER,
  AWAITING_PAYMENT: TONE_AMBER,
  AWAITING_DISPATCH: TONE_AMBER,

  // Client did their part, admin's turn
  PAID_PENDING_APPROVAL: TONE_BLUE,

  // Locked in flight against another transaction
  HELD_WITHDRAWAL: TONE_BLUE,
  HELD_LOAN: TONE_BLUE,
  HELD_TRADE: TONE_BLUE,
  LIENED: TONE_BLUE,
  PLEDGED: TONE_BLUE,

  // Internal / lineage states
  SPLIT: TONE_PURPLE,
  PARTIALLY_WITHDRAWN: TONE_PURPLE,

  // Terminal — fulfilled
  WITHDRAWN: TONE_GREY,
  TRADED_OUT: TONE_GREY,
  CANCELLED: TONE_GREY,
  DEFAULTED: TONE_GREY,

  // Failed / bad outcomes
  REJECTED: TONE_RED,
  FAILED: TONE_RED,
  SEIZED: TONE_RED,
  EXPIRED: TONE_RED,
};

/**
 * Render a backend SCREAMING_SNAKE_CASE status as a human-readable label.
 * Splits on underscores so multi-word states read correctly:
 *   "PENDING_PAYMENT"        → "Pending payment"
 *   "PAID_PENDING_APPROVAL"  → "Paid pending approval"
 *   "HELD_WITHDRAWAL"        → "Held withdrawal"
 */
const prettyStatus = (raw: string): string =>
  raw
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((w, i) => (i === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ");

const formatDate = (d?: string | null) => {
  if (!d) return "—";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatQuantity = (t: AdminTransaction): string => {
  if (typeof t.quantity === "number") return t.quantity.toLocaleString();
  if (typeof t.quantity === "string" && t.quantity.trim()) return t.quantity;
  return "—";
};

export const AdminTransactionTable = ({
  transactions,
  isLoading,
  isError,
  isFetching,
  onRetry,
  page,
  totalPages,
  total,
  onPageChange,
  hasActiveFilters,
  onClearFilters,
}: Props) => (
  <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.06)] overflow-hidden">
    <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between gap-2">
      <h3 className="text-base font-semibold text-[#101828]">Transactions</h3>
      {typeof total === "number" && !isLoading && (
        <span className="text-xs text-[#667085]">
          {total} transaction{total === 1 ? "" : "s"}
        </span>
      )}
    </div>

    {isLoading ? (
      <TableSkeleton />
    ) : isError ? (
      <div className="p-6">
        <ErrorPanel
          title="Couldn't load transactions"
          onRetry={onRetry}
          isRetrying={isFetching}
        />
      </div>
    ) : transactions.length === 0 ? (
      <Empty
        hasActiveFilters={hasActiveFilters}
        onClearFilters={onClearFilters}
      />
    ) : (
      <>
        <div className="w-full min-w-0 overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="bg-[#FAFAFB] border-b border-gray-100 sticky top-0 z-10">
              <tr>
                <Th>Reference</Th>
                <Th>Type</Th>
                <Th>Client</Th>
                <Th>Commodity</Th>
                <Th>Warehouse</Th>
                <Th>Receipt</Th>
                <Th align="right">Quantity</Th>
                <Th>Counterparty</Th>
                <Th>Date</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {transactions.map((t, idx) => {
                const typeKey = String(t.type ?? "").toUpperCase();
                const typeTone =
                  TYPE_TONES[typeKey] ?? {
                    bg: "bg-[#F2F4F7]",
                    text: "text-[#475467]",
                    ring: "ring-[#E4E7EC]",
                    dot: "bg-[#98A2B3]",
                  };
                const statusKey = String(t.status ?? "").toUpperCase();
                const statusTone = STATUS_TONES[statusKey] ?? null;

                return (
                  <tr
                    key={t.id ?? idx}
                    className={`group transition-colors duration-150 border-b border-gray-100 last:border-b-0 hover:!bg-[#F4F3FF] ${
                      idx % 2 === 1 ? "bg-[#FCFBFF]" : ""
                    }`}
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        <span className="inline-flex items-center justify-center w-1 h-5 rounded-full bg-gradient-to-b from-[#3850d9] to-[#7a4cff] opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                        <span className="text-sm font-semibold text-[#101828] tracking-tight font-mono">
                          {t.reference ?? t.id}
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ring-1 ring-inset ${typeTone.bg} ${typeTone.text} ${typeTone.ring}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${typeTone.dot}`}
                        />
                        {ADMIN_TRANSACTION_TYPE_LABELS[
                          typeKey as AdminTransactionType
                        ] ?? typeKey}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-[#475467]">
                      {transactionClientName(t)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-[#475467]">
                      {transactionCommodityName(t)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-[#475467]">
                      {transactionWarehouseLabel(t)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-[#5925DC] font-mono">
                      {t.receiptNumber ?? "—"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-[#475467] text-right tabular-nums">
                      {formatQuantity(t)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-[#475467]">
                      {transactionCounterparty(t)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-[#475467]">
                      {formatDate(t.date)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {statusKey && statusTone ? (
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ring-1 ring-inset ${statusTone.bg} ${statusTone.text} ${statusTone.ring}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${statusTone.dot}`}
                          />
                          {prettyStatus(statusKey)}
                        </span>
                      ) : (
                        <span className="text-xs text-[#98A2B3]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={onPageChange}
            isFetching={isFetching}
          />
        )}
      </>
    )}
  </div>
);

const Th = ({
  children,
  align = "left",
}: {
  children: React.ReactNode;
  align?: "left" | "right";
}) => (
  <th
    className={`px-4 py-3 text-${align} text-[11px] font-semibold text-[#475467] uppercase tracking-wider whitespace-nowrap`}
  >
    {children}
  </th>
);

const TableSkeleton = () => (
  <div className="p-4 flex flex-col gap-3">
    {Array.from({ length: 6 }).map((_, i) => (
      <div key={i} className="flex items-center gap-3">
        <Skeleton height={14} width={100} />
        <Skeleton height={18} width={80} radius="xl" />
        <Skeleton height={14} width={130} />
        <Skeleton height={14} width={90} />
        <Skeleton height={14} width={130} />
        <Skeleton height={14} width={80} />
        <Skeleton height={14} width={60} />
        <Skeleton height={14} width={110} />
        <Skeleton height={14} width={70} />
        <Skeleton height={18} width={70} radius="xl" />
      </div>
    ))}
  </div>
);

const ErrorPanel = ({
  title,
  onRetry,
  isRetrying,
}: {
  title: string;
  onRetry: () => void;
  isRetrying: boolean;
}) => (
  <div className="flex items-center gap-3 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-3">
    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white text-[#B42318]">
      <Warning2 size={16} color="currentColor" variant="Bold" />
    </span>
    <div className="flex-1 flex flex-col">
      <span className="text-sm font-semibold text-[#B42318]">{title}</span>
      <span className="text-xs text-[#B42318]/80">
        Please retry — if the problem persists, contact support.
      </span>
    </div>
    <Tooltip label={isRetrying ? "Retrying" : "Retry"} withArrow color="dark">
      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#B42318] bg-white ring-1 ring-inset ring-[#FECDCA] hover:bg-[#FEF3F2] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
      >
        <Refresh
          size={12}
          color="currentColor"
          className={isRetrying ? "animate-spin" : undefined}
        />
        {isRetrying ? "Retrying…" : "Retry"}
      </button>
    </Tooltip>
  </div>
);

const Empty = ({
  hasActiveFilters,
  onClearFilters,
}: {
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}) => (
  <div className="p-10 flex flex-col items-center text-center gap-3">
    <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#F4F3FF] text-[#5925DC]">
      <Chart size={22} color="currentColor" variant="Bold" />
    </span>
    <div>
      <h3 className="text-base font-semibold text-[#101828]">
        {hasActiveFilters
          ? "No transactions match your filters"
          : "No transactions yet"}
      </h3>
      <p className="text-sm text-[#667085] max-w-sm">
        {hasActiveFilters
          ? "Adjust the type, warehouse, or date range above."
          : "Withdrawals, loans, and trades will appear here as they happen."}
      </p>
    </div>
    {hasActiveFilters && (
      <button
        type="button"
        onClick={onClearFilters}
        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
      >
        Clear filters
      </button>
    )}
  </div>
);

const Pagination = ({
  page,
  totalPages,
  onPageChange,
  isFetching,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  isFetching: boolean;
}) => {
  const pages: (number | "…")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i += 1) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push("…");
    for (
      let i = Math.max(2, page - 1);
      i <= Math.min(totalPages - 1, page + 1);
      i += 1
    ) {
      pages.push(i);
    }
    if (page < totalPages - 2) pages.push("…");
    pages.push(totalPages);
  }

  return (
    <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gradient-to-r from-[#FAFAFB] via-white to-[#FAFAFB]">
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page <= 1 || isFetching}
        className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#344054] hover:bg-gray-50 hover:border-gray-300 rounded-lg border border-gray-200 bg-white transition-all shadow-[0_1px_2px_rgba(16,24,40,0.04)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <ArrowLeft size={16} color="#344054" />
        Previous
      </button>

      <div className="flex items-center gap-1.5">
        {pages.map((p, i) =>
          p === "…" ? (
            <span key={`${p}-${i}`} className="text-sm text-[#667085] px-1">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              disabled={isFetching}
              className={`w-9 h-9 rounded-lg text-sm font-semibold transition-colors cursor-pointer tabular-nums disabled:opacity-50 disabled:cursor-not-allowed ${
                p === page
                  ? "bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] text-white shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
                  : "text-[#475467] hover:bg-[#F4F3FF] hover:text-[#5925DC]"
              }`}
            >
              {p}
            </button>
          )
        )}
      </div>

      <button
        type="button"
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        disabled={page >= totalPages || isFetching}
        className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#344054] hover:bg-gray-50 hover:border-gray-300 rounded-lg border border-gray-200 bg-white transition-all shadow-[0_1px_2px_rgba(16,24,40,0.04)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Next
        <ArrowRight size={16} color="#344054" />
      </button>
    </div>
  );
};
