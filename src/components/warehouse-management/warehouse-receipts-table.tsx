"use client";

import { useMemo, useState } from "react";
import { Select } from "@mantine/core";

import { Shimmer } from "../shared/shimmer";
import {
  ArrowLeft,
  ArrowRight,
  Receipt1,
  Refresh,
  Warning2,
} from "iconsax-reactjs";

import {
  AdminWarehouseReceipt,
  WAREHOUSE_RECEIPT_APPROVAL_STATUS_LABELS,
  WAREHOUSE_RECEIPT_STATUS_LABELS,
  WarehouseReceiptApprovalStatus,
  WarehouseReceiptStatus,
} from "../../api/types/admin-warehouses";
import { useWarehouseReceipts } from "../../hooks/admin-warehouses/use-warehouse-receipts";

type Props = {
  warehouseId: string;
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

const RECEIPT_STATUS_OPTIONS = Object.entries(
  WAREHOUSE_RECEIPT_STATUS_LABELS
).map(([value, label]) => ({ value, label }));

const APPROVAL_STATUS_OPTIONS = Object.entries(
  WAREHOUSE_RECEIPT_APPROVAL_STATUS_LABELS
).map(([value, label]) => ({ value, label }));

const PAGE_LIMIT = 10;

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

const formatWeight = (r: AdminWarehouseReceipt): string => {
  if (typeof r.weightMt === "number") return `${r.weightMt} MT`;
  if (typeof r.quantity === "number") {
    return `${r.quantity}${r.unit ? ` ${r.unit}` : ""}`;
  }
  return "—";
};

const formatFee = (r: AdminWarehouseReceipt): string => {
  if (typeof r.storageFee !== "number") return "—";
  const currency = r.currency ?? "NGN";
  const symbol =
    currency === "NGN"
      ? "₦"
      : currency === "USD"
      ? "$"
      : currency === "EUR"
      ? "€"
      : currency === "GBP"
      ? "£"
      : "";
  return `${symbol}${r.storageFee.toLocaleString()}`;
};

const clientName = (r: AdminWarehouseReceipt): string =>
  r.clientName ||
  r.client?.name ||
  [r.client?.firstName, r.client?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim() ||
  "—";

const commodityName = (r: AdminWarehouseReceipt): string =>
  r.commodityName || r.commodity?.name || "—";

export const WarehouseReceiptsTable = ({ warehouseId }: Props) => {
  const [status, setStatus] = useState<WarehouseReceiptStatus | "">("");
  const [approvalStatus, setApprovalStatus] = useState<
    WarehouseReceiptApprovalStatus | ""
  >("");
  const [page, setPage] = useState(1);

  const params = useMemo(
    () => ({
      ...(status ? { status } : {}),
      ...(approvalStatus ? { approvalStatus } : {}),
      page,
      limit: PAGE_LIMIT,
    }),
    [status, approvalStatus, page]
  );

  const receipts = useWarehouseReceipts(warehouseId, params);

  const items = receipts.data?.items ?? [];
  const meta = receipts.data?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const hasActiveFilters = Boolean(status || approvalStatus);

  const resetFilters = () => {
    setStatus("");
    setApprovalStatus("");
    setPage(1);
  };

  return (
    // `min-w-0` lets this grid item shrink below the inner table's
    // 900px min-content width, so the table's own `overflow-x-auto`
    // engages instead of stretching the whole page horizontally.
    <div className="flex flex-col gap-3 min-w-0">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-lg font-semibold text-[#101828]">Receipts</h2>
        <div className="flex items-center gap-3 flex-wrap">
          <Select
            placeholder="All statuses"
            value={status || null}
            onChange={(value) => {
              setStatus((value ?? "") as WarehouseReceiptStatus | "");
              setPage(1);
            }}
            data={RECEIPT_STATUS_OPTIONS}
            clearable
            classNames={{
              input: "!h-10 !rounded-lg border-[#D0D5DD] !w-44 bg-white",
            }}
          />
          <Select
            placeholder="All approvals"
            value={approvalStatus || null}
            onChange={(value) => {
              setApprovalStatus(
                (value ?? "") as WarehouseReceiptApprovalStatus | ""
              );
              setPage(1);
            }}
            data={APPROVAL_STATUS_OPTIONS}
            clearable
            classNames={{
              input: "!h-10 !rounded-lg border-[#D0D5DD] !w-44 bg-white",
            }}
          />
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-[#5925DC] hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
        {receipts.isLoading ? (
          <Tableskeleton />
        ) : receipts.isError ? (
          <div className="p-6">
            <ErrorPanel
              title="Couldn't load receipts"
              onRetry={() => receipts.refetch()}
              isRetrying={receipts.isFetching}
            />
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 flex flex-col items-center text-center gap-2">
            <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#F4F3FF] text-[#5925DC]">
              <Receipt1 size={22} color="currentColor" variant="Bold" />
            </span>
            <p className="text-base font-semibold text-[#101828]">
              {hasActiveFilters
                ? "No receipts match your filters"
                : "No receipts yet"}
            </p>
            <p className="text-sm text-[#667085] max-w-sm">
              {hasActiveFilters
                ? "Adjust the filters above or clear them."
                : "Receipts issued at this warehouse will appear here."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-1 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="w-full min-w-0 overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead>
                  <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                    <Th>Receipt</Th>
                    <Th>Client</Th>
                    <Th>Commodity</Th>
                    <Th align="right">Weight</Th>
                    <Th>Deposit date</Th>
                    <Th align="right">Storage fee</Th>
                    <Th>Status</Th>
                    <Th>Approval</Th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((r) => {
                    const statusKey = String(r.status ?? "").toUpperCase();
                    const tone =
                      STATUS_TONES[statusKey] ?? STATUS_TONES.WITHDRAWN;
                    const approvalKey = String(
                      r.approvalStatus ?? ""
                    ).toUpperCase();
                    const approvalTone =
                      APPROVAL_TONES[approvalKey] ?? null;
                    return (
                      <tr
                        key={r.id}
                        className="border-b last:border-b-0 border-[#E5E7EB] hover:bg-[#FBFAFF]/50 transition-colors"
                      >
                        <td className="py-3 px-4 text-sm font-medium text-[#101828] font-mono">
                          {r.receiptNumber ?? r.id}
                        </td>
                        <td className="py-3 px-4 text-sm text-[#101828]">
                          {clientName(r)}
                        </td>
                        <td className="py-3 px-4 text-sm text-[#475467]">
                          {commodityName(r)}
                        </td>
                        <td className="py-3 px-4 text-sm text-[#475467] text-right tabular-nums">
                          {formatWeight(r)}
                        </td>
                        <td className="py-3 px-4 text-sm text-[#475467]">
                          {formatDate(r.depositDate ?? r.createdAt)}
                        </td>
                        <td className="py-3 px-4 text-sm text-[#475467] text-right tabular-nums">
                          {formatFee(r)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ring-1 ring-inset ${tone.bg} ${tone.text} ${tone.ring}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${tone.dot}`}
                            />
                            {WAREHOUSE_RECEIPT_STATUS_LABELS[
                              statusKey as WarehouseReceiptStatus
                            ] ?? statusKey}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {approvalKey && approvalTone ? (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ring-1 ring-inset ${approvalTone.bg} ${approvalTone.text} ${approvalTone.ring}`}
                            >
                              {WAREHOUSE_RECEIPT_APPROVAL_STATUS_LABELS[
                                approvalKey as WarehouseReceiptApprovalStatus
                              ] ?? approvalKey}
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
                total={meta?.total}
                onPageChange={setPage}
                isFetching={receipts.isFetching}
              />
            )}
          </>
        )}
      </div>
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

const Tableskeleton = () => (
  <div className="px-4 py-3 flex flex-col divide-y divide-gray-100">
    {Array.from({ length: 5 }).map((_, i) => (
      <div
        key={i}
        className="flex items-center gap-3 py-3"
        style={{ animationDelay: `${i * 60}ms` }}
      >
        <Shimmer width={90} height={12} rounded="sm" />
        <Shimmer width={120} height={12} rounded="sm" />
        <Shimmer width={80} height={12} rounded="sm" />
        <Shimmer width={70} height={12} rounded="sm" />
        <Shimmer width={90} height={12} rounded="sm" />
        <Shimmer width={70} height={12} rounded="sm" />
        <Shimmer width={70} height={18} rounded="full" />
        <Shimmer width={70} height={18} rounded="full" />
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
      <span className="text-xs text-[#B42318]/80">Please retry.</span>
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
}) => (
  <div className="flex items-center justify-between px-4 py-3 border-t border-[#E5E7EB]">
    <button
      type="button"
      onClick={() => onPageChange(Math.max(1, page - 1))}
      disabled={page <= 1 || isFetching}
      className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <ArrowLeft size={16} color="#344054" />
      Previous
    </button>
    <span className="text-xs text-[#667085]">
      Page {page} of {totalPages}
      {typeof total === "number" ? ` · ${total} receipts` : ""}
    </span>
    <button
      type="button"
      onClick={() => onPageChange(Math.min(totalPages, page + 1))}
      disabled={page >= totalPages || isFetching}
      className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
    >
      Next
      <ArrowRight size={16} color="#344054" />
    </button>
  </div>
);
