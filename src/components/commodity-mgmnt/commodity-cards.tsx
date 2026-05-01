"use client";

import clsx from "clsx";
import { Skeleton } from "@mantine/core";
import { motion } from "framer-motion";
import { ReceiptItem } from "iconsax-reactjs";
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

const STATUS_STYLES: Record<
  string,
  { pill: string; dot: string; ring: string }
> = {
  ACTIVE: {
    pill: "bg-[#ECFDF3] text-[#067647]",
    dot: "bg-[#12B76A]",
    ring: "ring-[#067647]/15",
  },
  PARTIALLY_WITHDRAWN: {
    pill: "bg-[#FFFAEB] text-[#B54708]",
    dot: "bg-[#B54708]",
    ring: "ring-[#B54708]/15",
  },
  PLEDGED: {
    pill: "bg-[#F4F3FF] text-[#5925DC]",
    dot: "bg-[#5925DC]",
    ring: "ring-[#5925DC]/15",
  },
  LIEN: {
    pill: "bg-[#FEF3F2] text-[#B42318]",
    dot: "bg-[#F04438]",
    ring: "ring-[#B42318]/15",
  },
  WITHDRAWN: {
    pill: "bg-[#F9FAFB] text-[#475467]",
    dot: "bg-[#667085]",
    ring: "ring-[#475467]/15",
  },
  EXPIRED: {
    pill: "bg-[#FEF3F2] text-[#B42318]",
    dot: "bg-[#F04438]",
    ring: "ring-[#B42318]/15",
  },
  CANCELLED: {
    pill: "bg-[#F9FAFB] text-[#475467]",
    dot: "bg-[#667085]",
    ring: "ring-[#475467]/15",
  },
  TRADED: {
    pill: "bg-[#F4F3FF] text-[#4A3AFF]",
    dot: "bg-[#4A3AFF]",
    ring: "ring-[#4A3AFF]/15",
  },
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
    <span className="text-xs font-semibold text-[#101828] text-right">
      {value}
    </span>
  </div>
);

const SectionHeader = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-2 py-1">
    <span className="text-[10px] font-bold text-[#475467] uppercase tracking-wider">
      {children}
    </span>
    <span className="flex-1 h-px bg-gradient-to-r from-gray-200 to-transparent" />
  </div>
);

const SkeletonCard = () => (
  <div className="bg-white border border-gray-100 rounded-2xl p-4 flex flex-col gap-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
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
    <motion.div
      initial="hidden"
      animate="show"
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.05 } },
      }}
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
    >
      {receipts.map((item) => {
        const status = item.status?.toUpperCase() ?? "";
        const style = STATUS_STYLES[status] ?? STATUS_STYLES.CANCELLED;
        const unit = formatUnit(item.unit ?? fallbackUnit);

        return (
          <motion.div
            key={item.id}
            variants={{
              hidden: { opacity: 0, y: 8 },
              show: { opacity: 1, y: 0 },
            }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -3 }}
            className="relative bg-white border border-gray-100 rounded-2xl p-4 flex flex-col gap-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)] hover:shadow-[0_18px_40px_-18px_rgba(56,80,217,0.25)] transition-shadow duration-300 overflow-hidden group"
          >
            {/* Decorative accent stripe */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-60 group-hover:opacity-100 transition-opacity"
            />

            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#EEF2FF] to-[#F4F3FF] ring-1 ring-inset ring-[#E0DDFF]">
                  <ReceiptItem size={18} color="#3850d9" variant="Bold" />
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
                    Receipt ID
                  </span>
                  <span className="text-sm font-bold text-[#101828] tracking-tight">
                    {item.receiptNumber}
                  </span>
                </div>
              </div>
              <span
                className={clsx(
                  "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ring-1 ring-inset",
                  style.pill,
                  style.ring
                )}
              >
                <span className={clsx("w-1.5 h-1.5 rounded-full", style.dot)} />
                {prettyStatus(item.status)}
              </span>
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
                  <span className="tabular-nums">
                    {item.quantity?.toLocaleString() ?? 0}
                    {unit ? ` ${unit}` : ""}
                  </span>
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
          </motion.div>
        );
      })}
    </motion.div>
  );
};
