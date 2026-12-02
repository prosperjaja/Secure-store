"use client";

import { useEffect, useState } from "react";
import { CloseButton, Skeleton } from "@mantine/core";

import {
  AdminReceipt,
  receiptClientName,
  receiptCommodityName,
  receiptWarehouseName,
} from "../../../api/types/admin-receipts";
import { LIST_PAGE_SIZE } from "../../../api/types/common";
import { usePendingApprovals } from "../../../hooks/admin-receipts/use-pending-approvals";
import { EmptyState } from "../../shared/empty-state";
import { Pagination } from "../../ui/data-table";
import { Button } from "../../ui/mantine/button";
import { StatusBadge } from "../../ui/status-badge";
import { formatDate, formatQtyUnit } from "../../../lib/format";

type Props = {
  onClose: () => void;
  onViewReceipt: (receipt: AdminReceipt) => void;
};

/** What the TA is being asked to decide on for a queued receipt. */
const requestLabel = (r: AdminReceipt): string => {
  switch ((r.request?.kind ?? "").toUpperCase()) {
    case "WITHDRAWAL":
      return "Withdrawal";
    case "LOAN":
      return "Loan";
    case "TRADE":
      return "Trade";
    default:
      return "Deposit";
  }
};

const quantityOf = (r: AdminReceipt) =>
  formatQtyUnit(
    r.quantity ?? r.weightMt,
    r.quantityUnit ??
      r.commodity?.unitOfMeasure ??
      (typeof r.weightMt === "number" ? "METRIC_TON" : undefined),
  );

/** Maker-checker: this admin recorded or confirmed it, so another approves. */
export const AnotherAdminBadge = () => (
  <span title="You recorded or confirmed this, so another administrator must approve it. You can still reject it.">
    <StatusBadge tone="neutral" label="Another admin approves" />
  </span>
);

/**
 * One queued receipt: what it is, who it belongs to and a Review button
 * that opens the details modal where the decision is made. Shared by the
 * drawer and the queue card on the receipts page.
 */
export const PendingApprovalRow = ({
  receipt: r,
  onReview,
}: {
  receipt: AdminReceipt;
  onReview: (receipt: AdminReceipt) => void;
}) => {
  const qty = quantityOf(r);
  return (
    <li className="flex items-center justify-between gap-3 px-5 py-3.5">
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium text-gray-900">
            {receiptCommodityName(r)}
            {qty !== "—" && (
              <span className="font-normal text-gray-500 tabular-nums">
                {" "}
                · {qty}
              </span>
            )}
          </span>
          <StatusBadge tone="neutral" label={requestLabel(r)} />
          {r.selfApprovalBlocked && <AnotherAdminBadge />}
        </div>
        <span className="truncate text-xs text-gray-500">
          {receiptClientName(r)} · {receiptWarehouseName(r)} ·{" "}
          {formatDate(
            r.request?.requestedAt ??
              r.depositDate ??
              r.dateIssued ??
              r.createdAt,
          )}
        </span>
      </div>
      <Button
        variant="default"
        size="xs"
        onClick={() => onReview(r)}
        aria-label={`Review ${r.receiptNumber ?? receiptCommodityName(r)}`}
        className="shrink-0"
      >
        Review
      </Button>
    </li>
  );
};

export const ReceiptApprovalDrawer = ({ onClose, onViewReceipt }: Props) => {
  // The whole queue, oldest first, a page at a time (B-19).
  const [page, setPage] = useState(1);
  const pending = usePendingApprovals({ page, limit: LIST_PAGE_SIZE });
  const items = pending.data?.items ?? [];
  const total = pending.data?.meta?.total ?? 0;
  const lastPage = Math.max(1, pending.data?.meta?.totalPages ?? 1);

  // The queue shrank while open (decided elsewhere): back to the last page.
  useEffect(() => {
    if (!pending.isLoading && page > lastPage) setPage(lastPage);
  }, [pending.isLoading, page, lastPage]);

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-gray-200 px-5 py-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-base font-semibold text-gray-900">
            Awaiting your approval
          </h2>
          <p className="text-sm text-gray-500">
            {pending.isLoading
              ? "Loading the queue…"
              : `${total} ${
                  total === 1 ? "request" : "requests"
                } to review. Open one to approve or reject it.`}
          </p>
        </div>
        <CloseButton onClick={onClose} aria-label="Close" />
      </div>

      <div className="flex-1 overflow-y-auto">
        {pending.isLoading ? (
          <ul className="divide-y divide-gray-100">
            {Array.from({ length: 4 }).map((_, i) => (
              <li key={i} className="flex items-center gap-3 px-5 py-4">
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton height={12} width="55%" radius="sm" />
                  <Skeleton height={10} width="40%" radius="sm" />
                </div>
                <Skeleton height={28} width={64} radius="md" />
              </li>
            ))}
          </ul>
        ) : pending.isError ? (
          <EmptyState
            tone="error"
            title="Couldn't load pending approvals"
            description="Something went wrong talking to the server."
            action={
              <Button
                variant="default"
                size="sm"
                onClick={() => pending.refetch()}
                loading={pending.isFetching}
              >
                Try again
              </Button>
            }
          />
        ) : items.length === 0 ? (
          <EmptyState
            title="All caught up"
            description="There are no receipts awaiting your approval right now."
          />
        ) : (
          <ul className="divide-y divide-gray-100">
            {items.map((r) => (
              <PendingApprovalRow
                key={r.id}
                receipt={r}
                onReview={onViewReceipt}
              />
            ))}
          </ul>
        )}
      </div>

      {!pending.isError && lastPage > 1 && (
        <Pagination
          page={page}
          totalPages={lastPage}
          total={total}
          onChange={setPage}
        />
      )}
    </div>
  );
};
