"use client";

import clsx from "clsx";
import { Skeleton } from "@mantine/core";
import { ReceiptListItem } from "../../api/types/receipts";
import { EmptyState } from "../shared/empty-state";
import { formatUnit } from "../request-withdrawal/fee-utils";

interface CommodityCardsProps {
  receipts: ReceiptListItem[];
  isLoading: boolean;
  isError: boolean;
  search: string;
  fallbackUnit?: string;
  fallbackCommodityName?: string;
}

const STATUS_STYLES: Record<string, { pill: string; dot: string }> = {
  ACTIVE: { pill: "bg-[#ECFDF3] text-[#12B76A]", dot: "bg-[#12B76A]" },
  PARTIALLY_WITHDRAWN: { pill: "bg-[#FFFAEB] text-[#B54708]", dot: "bg-[#B54708]" },
  PLEDGED: { pill: "bg-[#F4F3FF] text-[#5925DC]", dot: "bg-[#5925DC]" },
  LIEN: { pill: "bg-[#FEF5F3] text-[#F04438]", dot: "bg-[#F04438]" },
  WITHDRAWN: { pill: "bg-[#F9FAFB] text-[#667085]", dot: "bg-[#667085]" },
  EXPIRED: { pill: "bg-[#FEF5F3] text-[#F04438]", dot: "bg-[#F04438]" },
  CANCELLED: { pill: "bg-[#F9FAFB] text-[#667085]", dot: "bg-[#667085]" },
  TRADED: { pill: "bg-[#F4F3FF] text-[#4A3AFF]", dot: "bg-[#4A3AFF]" },
};

const prettyStatus = (raw?: string) =>
  (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
};

const Row = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex justify-between items-center">
    <span className="text-xs text-[#667085]">{label}</span>
    <span className="text-xs font-medium text-[#101828] text-right">
      {value}
    </span>
  </div>
);

const SectionHeader = ({ children }: { children: React.ReactNode }) => (
  <div className="flex justify-between items-center py-2 border-b border-dashed border-[#E5E7EB]">
    <span className="text-xs text-[#667085]">{children}</span>
  </div>
);

const SkeletonCard = () => (
  <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col gap-3">
    <Skeleton height={20} width="60%" />
    <Skeleton height={14} width="40%" />
    <div className="flex flex-col gap-2 mt-1">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} height={14} />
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
      <EmptyState
        tone="error"
        title="Couldn't load receipts"
        description="Something went wrong while fetching receipts for this commodity."
      />
    );
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  if (!receipts.length) {
    return (
      <EmptyState
        title={search ? "No receipts match your search" : "No receipts yet"}
        description={
          search
            ? "Try a different keyword or clear the search."
            : "Deposits you make against this commodity will show up here."
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {receipts.map((item) => {
        const status = item.status?.toUpperCase() ?? "";
        const style =
          STATUS_STYLES[status] ?? STATUS_STYLES.CANCELLED;
        const unit = formatUnit(item.unit ?? fallbackUnit);

        return (
          <div
            key={item.id}
            className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col gap-3 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-base font-semibold text-[#101828]">
                  Receipt ID: {item.receiptNumber}
                </span>
                <span
                  className={clsx(
                    "w-fit px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1.5",
                    style.pill
                  )}
                >
                  <span className={clsx("w-1.5 h-1.5 rounded-full", style.dot)} />
                  {prettyStatus(item.status)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <SectionHeader>Commodity Information</SectionHeader>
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
                  <>
                    {item.quantity?.toLocaleString() ?? 0}
                    {unit ? ` ${unit}` : ""}
                  </>
                }
              />
              <Row label="Grade" value={item.grade ?? "—"} />

              <SectionHeader>Storage Information</SectionHeader>
              <Row label="Warehouse" value={item.warehouse ?? "—"} />
              <Row
                label="Date of Deposit"
                value={formatDate(item.dateOfDeposit)}
              />
              <Row label="Expiry Date" value={formatDate(item.expiryDate)} />
            </div>
          </div>
        );
      })}
    </div>
  );
};
