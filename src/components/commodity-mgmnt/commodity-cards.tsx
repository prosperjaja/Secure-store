"use client";

import { Skeleton } from "@mantine/core";

import { ReceiptListItem } from "../../api/types/receipts";
import { EmptyState } from "../shared/empty-state";
import { StatusBadge } from "../ui/status-badge";
import { formatDate, formatQtyUnit } from "../../lib/format";

interface CommodityCardsProps {
  receipts: ReceiptListItem[];
  isLoading: boolean;
  isError: boolean;
  search: string;
  fallbackUnit?: string;
  fallbackCommodityName?: string;
}

const Row = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-3">
    <dt className="text-sm text-gray-500">{label}</dt>
    <dd className="truncate text-right text-sm font-medium text-gray-900">
      {value}
    </dd>
  </div>
);

const SkeletonCard = () => (
  <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
    <Skeleton height={18} width="60%" radius="sm" />
    <div className="mt-1 flex flex-col gap-2.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} height={12} radius="sm" />
      ))}
    </div>
  </div>
);

export const CommodityCards = ({
  receipts,
  isLoading,
  isError,
  search,
  fallbackUnit,
  fallbackCommodityName,
}: CommodityCardsProps) => {
  if (isError) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white">
        <EmptyState
          tone="error"
          title="Couldn't load receipts"
          description="Something went wrong loading receipts for this commodity."
        />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  if (!receipts.length) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white">
        <EmptyState
          title={search ? "No receipts match your search" : "No receipts yet"}
          description={
            search
              ? "Try a different keyword or clear the search."
              : "Deposits recorded against this commodity appear here."
          }
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {receipts.map((item) => (
        <article
          key={item.id}
          className="flex min-w-0 flex-col gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-xs"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-xs text-gray-500">Receipt</span>
              <span className="break-all text-sm font-semibold text-gray-900 tabular-nums">
                {item.receiptNumber}
              </span>
            </div>
            <StatusBadge status={item.status} />
          </div>

          <dl className="flex flex-col gap-2 border-t border-gray-100 pt-4">
            <Row
              label="Commodity"
              value={
                item.commodity ??
                item.commodityName ??
                fallbackCommodityName ??
                "—"
              }
            />
            <Row
              label="Quantity"
              value={
                <span className="tabular-nums">
                  {formatQtyUnit(item.quantity ?? 0, item.unit ?? fallbackUnit)}
                </span>
              }
            />
            <Row label="Grade" value={item.grade ?? "—"} />
            <Row
              label="Warehouse"
              value={item.warehouseName ?? item.warehouse ?? "—"}
            />
            <Row
              label="Deposited"
              value={formatDate(item.dateOfDeposit ?? item.depositDate)}
            />
            <Row label="Expires" value={formatDate(item.expiryDate)} />
          </dl>
        </article>
      ))}
    </div>
  );
};
