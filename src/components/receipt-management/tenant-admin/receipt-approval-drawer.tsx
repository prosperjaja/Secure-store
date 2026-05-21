"use client";

import { Skeleton } from "@mantine/core";
import {
  CloseCircle,
  Receipt1,
  Refresh,
  TickCircle,
  Warning2,
} from "iconsax-reactjs";

import {
  AdminReceipt,
  receiptClientName,
  receiptCommodityName,
  receiptWarehouseName,
} from "../../../api/types/admin-receipts";
import { usePendingApprovals } from "../../../hooks/admin-receipts/use-pending-approvals";

type Props = {
  onClose: () => void;
  onViewReceipt: (receipt: AdminReceipt) => void;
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

export const ReceiptApprovalDrawer = ({ onClose, onViewReceipt }: Props) => {
  const pending = usePendingApprovals();
  const items = pending.data ?? [];

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header band */}
      <div
        className="relative px-6 py-5 text-white overflow-hidden"
        style={{
          backgroundImage:
            "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
        }}
      >
        <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-[#7a4cff]/30 blur-3xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
              <Receipt1 size={18} color="#fff" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2 py-0.5 rounded-full text-white/95">
                Action needed
              </span>
              <h2 className="text-lg font-bold tracking-tight">
                Receipts awaiting approval
              </h2>
              <p className="text-xs text-white/75">
                {pending.isLoading
                  ? "Loading…"
                  : `${items.length} receipt${
                      items.length === 1 ? "" : "s"
                    } pending your review`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 rounded-lg hover:bg-white/15 cursor-pointer transition-colors"
          >
            <CloseCircle size={22} color="#fff" variant="Bold" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {pending.isLoading ? (
          <div className="p-5 flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-[#E5E7EB] p-3 flex items-center gap-3"
              >
                <Skeleton height={36} width={36} radius="md" />
                <div className="flex-1 flex flex-col gap-1.5">
                  <Skeleton height={12} width="60%" />
                  <Skeleton height={10} width="40%" />
                </div>
                <Skeleton height={28} width={56} radius="md" />
              </div>
            ))}
          </div>
        ) : pending.isError ? (
          <div className="p-5">
            <div className="flex items-center gap-3 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-3">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white text-[#B42318]">
                <Warning2 size={16} color="currentColor" variant="Bold" />
              </span>
              <div className="flex-1 flex flex-col">
                <span className="text-sm font-semibold text-[#B42318]">
                  Couldn&apos;t load pending receipts
                </span>
                <span className="text-xs text-[#B42318]/80">Please retry.</span>
              </div>
              <button
                type="button"
                onClick={() => pending.refetch()}
                disabled={pending.isFetching}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#B42318] bg-white ring-1 ring-inset ring-[#FECDCA] hover:bg-[#FEF3F2] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                <Refresh
                  size={12}
                  color="currentColor"
                  className={pending.isFetching ? "animate-spin" : undefined}
                />
                Retry
              </button>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center text-center gap-2 p-10">
            <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#ECFDF3] text-[#067647]">
              <TickCircle size={22} color="currentColor" variant="Bold" />
            </span>
            <p className="text-base font-semibold text-[#101828]">
              All caught up
            </p>
            <p className="text-sm text-[#667085] max-w-xs">
              There are no receipts awaiting your approval right now.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#F2F4F7]">
            {items.map((r) => (
              <li
                key={r.id}
                className="flex items-start justify-between px-6 py-4 gap-3 hover:bg-[#FBFAFF]/40 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#F4F3FF] text-[#5925DC] flex-shrink-0">
                    <Receipt1 size={16} color="currentColor" variant="Bold" />
                  </span>
                  <div className="flex flex-col leading-tight min-w-0">
                    <span className="text-sm font-semibold text-[#101828] truncate">
                      {receiptCommodityName(r)} deposit
                    </span>
                    <span className="text-xs text-[#667085] truncate">
                      {receiptClientName(r)} · {receiptWarehouseName(r)}
                    </span>
                    <span className="text-xs text-[#667085]">
                      {formatDate(
                        r.depositDate ?? r.dateIssued ?? r.createdAt
                      )}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onViewReceipt(r)}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#4F46E5] rounded-lg hover:bg-[#4338CA] cursor-pointer transition-colors flex-shrink-0"
                >
                  Review
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
