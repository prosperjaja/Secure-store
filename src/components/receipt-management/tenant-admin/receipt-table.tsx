"use client";

import { Tooltip } from "@mantine/core";

import { Shimmer } from "../../shared/shimmer";
import { PersonAvatar } from "../../shared/person-avatar";
import {
  ArrowLeft,
  ArrowRight,
  Receipt1,
  Refresh,
  Warning2,
} from "iconsax-reactjs";

import {
  ADMIN_APPROVAL_STATUS_LABELS,
  ADMIN_RECEIPT_STATUS_LABELS,
  AdminReceipt,
  AdminReceiptApprovalStatus,
  AdminReceiptStatus,
  receiptClientName,
  receiptCommodityName,
  receiptManagerName,
  receiptWarehouseName,
} from "../../../api/types/admin-receipts";

// Re-export so existing imports keep compiling.
export type Receipt = AdminReceipt;

type Props = {
  receipts: AdminReceipt[];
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
  onViewReceipt: (receipt: AdminReceipt) => void;
  /** When true, drops the table's own card chrome — assumes it's nested in an outer card. */
  flush?: boolean;
};

const STATUS_TONES: Record<
  string,
  { bg: string; text: string; ring: string; dot: string }
> = {
  ACTIVE: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#ABEFC6]",
    dot: "bg-[#12B76A]",
  },
  PLEDGED: {
    bg: "bg-[#EFF8FF]",
    text: "text-[#175CD3]",
    ring: "ring-[#B2DDFF]",
    dot: "bg-[#175CD3]",
  },
  LIEN: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#FEDF89]",
    dot: "bg-[#F79009]",
  },
  WITHDRAWN: {
    bg: "bg-[#F2F4F7]",
    text: "text-[#475467]",
    ring: "ring-[#E4E7EC]",
    dot: "bg-[#98A2B3]",
  },
  PARTIALLY_WITHDRAWN: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#5925DC]",
    ring: "ring-[#E9D7FE]",
    dot: "bg-[#5925DC]",
  },
  TRADED: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#5925DC]",
    ring: "ring-[#E9D7FE]",
    dot: "bg-[#7a4cff]",
  },
  CANCELLED: {
    bg: "bg-[#F2F4F7]",
    text: "text-[#475467]",
    ring: "ring-[#E4E7EC]",
    dot: "bg-[#98A2B3]",
  },
  EXPIRED: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#FECDCA]",
    dot: "bg-[#F04438]",
  },
};

const APPROVAL_TONES: Record<
  string,
  { bg: string; text: string; ring: string }
> = {
  PENDING: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#FEDF89]",
  },
  APPROVED: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#ABEFC6]",
  },
  REJECTED: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#FECDCA]",
  },
};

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

export const ReceiptTable = ({
  receipts,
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
  onViewReceipt,
  flush = false,
}: Props) => {
  const wrapperClass = flush
    ? "overflow-hidden"
    : "bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] overflow-hidden";

  return (
    <div className={wrapperClass}>
      {!flush && (
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-[#101828]">Receipts</h3>
          {typeof total === "number" && !isLoading && (
            <span className="text-xs text-[#667085]">
              {total} receipt{total === 1 ? "" : "s"}
            </span>
          )}
        </div>
      )}

      {isLoading ? (
        <TableSkeleton />
      ) : isError ? (
        <div className="p-6">
          <ErrorPanel
            title="Couldn't load receipts"
            onRetry={onRetry}
            isRetrying={isFetching}
          />
        </div>
      ) : receipts.length === 0 ? (
        <Empty
          hasActiveFilters={hasActiveFilters}
          onClearFilters={onClearFilters}
        />
      ) : (
        <>
          <div className="w-full min-w-0 overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="bg-[#FBFAFF]/60 border-b border-gray-100">
                  <Th>Receipt</Th>
                  <Th>Client</Th>
                  <Th>Commodity</Th>
                  <Th>Warehouse</Th>
                  <Th>Manager</Th>
                  <Th>Issued</Th>
                  <Th>Status</Th>
                  <Th>Approval</Th>
                  <Th align="right">Action</Th>
                </tr>
              </thead>
              <tbody>
                {receipts.map((r) => {
                  const statusKey = String(r.status ?? "").toUpperCase();
                  const tone =
                    STATUS_TONES[statusKey] ?? STATUS_TONES.WITHDRAWN;
                  const approvalKey = String(
                    r.approvalStatus ?? ""
                  ).toUpperCase();
                  const approvalTone = APPROVAL_TONES[approvalKey] ?? null;

                  return (
                    <tr
                      key={r.id}
                      className="group border-b last:border-b-0 border-gray-100 hover:bg-gradient-to-r hover:from-[#F4F3FF]/60 hover:via-white hover:to-transparent transition-colors"
                    >
                      <td className="py-2.5 px-4 text-[13px] font-semibold text-[#101828] font-mono tracking-tight">
                        {r.receiptNumber ?? r.id}
                      </td>
                      <td className="py-2.5 px-4 text-[13px] text-[#101828]">
                        {receiptClientName(r)}
                      </td>
                      <td className="py-2.5 px-4 text-[13px] text-[#475467]">
                        {receiptCommodityName(r)}
                      </td>
                      <td className="py-2.5 px-4 text-[13px] text-[#475467]">
                        {receiptWarehouseName(r)}
                      </td>
                      <td className="py-2.5 px-4 text-[13px] text-[#475467]">
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <PersonAvatar
                            src={r.manager?.profilePhotoUrl}
                            name={receiptManagerName(r)}
                            size={24}
                          />
                          <span className="truncate">
                            {receiptManagerName(r)}
                          </span>
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-[13px] text-[#475467]">
                        {formatDate(
                          r.dateIssued ?? r.depositDate ?? r.createdAt
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        {statusKey ? (
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold ring-1 ring-inset ${tone.bg} ${tone.text} ${tone.ring}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${tone.dot}`}
                            />
                            {ADMIN_RECEIPT_STATUS_LABELS[
                              statusKey as AdminReceiptStatus
                            ] ?? statusKey}
                          </span>
                        ) : (
                          <span className="text-xs text-[#98A2B3]">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        {approvalKey && approvalTone ? (
                          <span
                            className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold ring-1 ring-inset ${approvalTone.bg} ${approvalTone.text} ${approvalTone.ring}`}
                          >
                            {ADMIN_APPROVAL_STATUS_LABELS[
                              approvalKey as AdminReceiptApprovalStatus
                            ] ?? approvalKey}
                          </span>
                        ) : (
                          <span className="text-xs text-[#98A2B3]">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <Tooltip label="View receipt" withArrow color="dark">
                          <button
                            type="button"
                            onClick={() => onViewReceipt(r)}
                            className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold text-[#5925DC] bg-[#F4F3FF] ring-1 ring-inset ring-[#E0DDFF] hover:bg-[#EAE7FF] cursor-pointer transition-colors"
                          >
                            View
                          </button>
                        </Tooltip>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            onPageChange={onPageChange}
            isFetching={isFetching}
          />
        </>
      )}
    </div>
  );
};

const Th = ({
  children,
  align = "left",
}: {
  children: React.ReactNode;
  align?: "left" | "right";
}) => (
  <th
    className={`py-3 px-4 text-${align} text-xs font-medium text-[#667085] whitespace-nowrap`}
  >
    {children}
  </th>
);

const TableSkeleton = () => (
  // Real gradient-sweep placeholders that match the live row rhythm:
  // narrow id/numbers, medium text, two badge pills, action chip.
  <div className="px-4 py-3 flex flex-col divide-y divide-gray-100">
    {Array.from({ length: 6 }).map((_, i) => (
      <div
        key={i}
        className="flex items-center gap-3 py-3"
        style={{ animationDelay: `${i * 60}ms` }}
      >
        <Shimmer width={90} height={12} rounded="sm" />
        <Shimmer width={140} height={12} rounded="sm" />
        <Shimmer width={80} height={12} rounded="sm" />
        <Shimmer width={120} height={12} rounded="sm" />
        <Shimmer width={90} height={12} rounded="sm" />
        <Shimmer width={70} height={12} rounded="sm" />
        <Shimmer width={70} height={18} rounded="full" />
        <Shimmer width={70} height={18} rounded="full" />
        <Shimmer width={48} height={24} rounded="md" />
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
      <Receipt1 size={22} color="currentColor" variant="Bold" />
    </span>
    <div>
      <h3 className="text-base font-semibold text-[#101828]">
        {hasActiveFilters
          ? "No receipts match your filters"
          : "No receipts yet"}
      </h3>
      <p className="text-sm text-[#667085] max-w-sm">
        {hasActiveFilters
          ? "Adjust the search or filters above."
          : "Receipts issued across your warehouses will appear here."}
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
  total,
  onPageChange,
  isFetching,
}: {
  page: number;
  totalPages: number;
  total?: number;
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
    <div className="flex items-center justify-between px-4 py-3 border-t border-[#E5E7EB] bg-gradient-to-r from-[#FAFAFB] via-white to-[#FAFAFB]">
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page <= 1 || isFetching}
        className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] bg-white rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <ArrowLeft size={16} color="#344054" />
        Previous
      </button>
      <div className="flex items-center gap-1">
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
              disabled={isFetching || p === page}
              className={`w-8 h-8 flex items-center justify-center text-sm font-medium rounded-lg cursor-pointer transition-colors tabular-nums ${
                p === page
                  ? "text-white bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)] cursor-default"
                  : "text-[#344054] hover:bg-[#F4F3FF] hover:text-[#5925DC]"
              }`}
            >
              {p}
            </button>
          )
        )}
      </div>
      <div className="flex items-center gap-3">
        {typeof total === "number" && (
          <span className="text-xs text-[#667085] tabular-nums">
            {total} entr{total === 1 ? "y" : "ies"}
          </span>
        )}
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages || isFetching}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] bg-white rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
          <ArrowRight size={16} color="#344054" />
        </button>
      </div>
    </div>
  );
};
