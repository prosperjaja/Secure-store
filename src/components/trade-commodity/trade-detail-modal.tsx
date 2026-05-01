"use client";

import { Modal, Skeleton } from "@mantine/core";
import clsx from "clsx";
import { motion } from "framer-motion";
import { Shop } from "iconsax-reactjs";

import { useTradeDetail } from "../../hooks/trades/use-trade-detail";
import { TradeDetail } from "../../api/types/trades";
import { EmptyState } from "../shared/empty-state";
import { formatMoney, formatPersonName } from "./trade-helpers";
import { formatUnit } from "../request-withdrawal/fee-utils";

interface TradeDetailModalProps {
  tradeId: string | null;
  onClose: () => void;
}

const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; ring: string; dot: string }
> = {
  LISTED: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#067647]/15",
    dot: "bg-[#12B76A]",
  },
  OPEN: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#067647]/15",
    dot: "bg-[#12B76A]",
  },
  PENDING: {
    bg: "bg-[#FEF6EE]",
    text: "text-[#B54708]",
    ring: "ring-[#B54708]/15",
    dot: "bg-[#F79009]",
  },
  SETTLED: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#5925DC]",
    ring: "ring-[#5925DC]/15",
    dot: "bg-[#5925DC]",
  },
  COMPLETED: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#5925DC]",
    ring: "ring-[#5925DC]/15",
    dot: "bg-[#5925DC]",
  },
  CANCELLED: {
    bg: "bg-[#F9FAFB]",
    text: "text-[#475467]",
    ring: "ring-[#475467]/15",
    dot: "bg-[#667085]",
  },
  EXPIRED: {
    bg: "bg-[#F9FAFB]",
    text: "text-[#475467]",
    ring: "ring-[#475467]/15",
    dot: "bg-[#667085]",
  },
};

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const Field = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex flex-col gap-1">
    <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
      {label}
    </span>
    <span className="text-sm font-semibold text-[#101828] break-all">
      {value}
    </span>
  </div>
);

const Body = ({ trade }: { trade: TradeDetail }) => {
  const status = trade.status?.toUpperCase() ?? "";
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.CANCELLED;
  const unit = formatUnit(trade.receipt?.unit);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col gap-4"
    >
      {/* Header card */}
      <div className="relative overflow-hidden rounded-xl border border-gray-100 bg-gradient-to-br from-[#F8F9FF] via-white to-[#FBFAFF] p-4">
        <div className="pointer-events-none absolute -top-12 -right-10 w-40 h-40 rounded-full bg-[#7a4cff]/10 blur-3xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <Shop size={20} color="#3850d9" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
                Reference
              </span>
              <span className="text-sm font-bold text-[#101828] tracking-tight break-all">
                {trade.reference}
              </span>
            </div>
          </div>
          <span
            className={clsx(
              "inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full ring-1 ring-inset",
              style.bg,
              style.ring
            )}
          >
            <span className={clsx("w-1.5 h-1.5 rounded-full", style.dot)} />
            <span className={clsx("text-xs font-semibold", style.text)}>
              {trade.status ?? "—"}
            </span>
          </span>
        </div>
      </div>

      {/* Headline price */}
      <div className="relative overflow-hidden rounded-xl p-4 text-white shadow-[0_14px_38px_-18px_rgba(40,30,160,0.45)]"
        style={{
          backgroundImage:
            "radial-gradient(at 12% 28%, rgba(123,76,255,0.55) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.55) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
        }}
      >
        <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-[#7a4cff]/30 blur-3xl" />
        <div className="relative flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/70">
            Total list price
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums bg-gradient-to-r from-white to-emerald-200 bg-clip-text text-transparent">
              {formatMoney(trade.totalPrice)}
            </span>
            <span className="text-xs text-white/65 tabular-nums">
              {trade.quantity.toLocaleString()}
              {unit ? ` ${unit}` : ""} × {formatMoney(trade.pricePerUnit)}
            </span>
          </div>
        </div>
      </div>

      {/* Details grid */}
      <div className="rounded-xl border border-gray-100 p-4 grid grid-cols-2 gap-x-4 gap-y-4">
        <Field
          label="Listing ID"
          value={
            <span className="text-xs font-mono text-[#101828] break-all">
              {trade.id}
            </span>
          }
        />
        {trade.receipt?.receiptNumber && (
          <Field label="Receipt" value={trade.receipt.receiptNumber} />
        )}
        {trade.receipt?.commodity && (
          <Field label="Commodity" value={trade.receipt.commodity} />
        )}
        {trade.receipt?.warehouse && (
          <Field label="Warehouse" value={trade.receipt.warehouse} />
        )}
        <Field
          label="Quantity"
          value={
            <span className="tabular-nums">
              {trade.quantity.toLocaleString()}
              {unit ? ` ${unit}` : ""}
            </span>
          }
        />
        <Field
          label="Price per unit"
          value={
            <span className="tabular-nums">
              {formatMoney(trade.pricePerUnit)}
            </span>
          }
        />
        <Field label="Seller" value={formatPersonName(trade.seller)} />
        <Field
          label="Buyer"
          value={
            trade.buyer ? formatPersonName(trade.buyer) : "Awaiting buyer"
          }
        />
        <Field label="Created" value={formatDate(trade.createdAt)} />
        {trade.settledAt && (
          <Field label="Settled" value={formatDate(trade.settledAt)} />
        )}
      </div>
    </motion.div>
  );
};

export const TradeDetailModal = ({
  tradeId,
  onClose,
}: TradeDetailModalProps) => {
  const { data, isLoading, isError } = useTradeDetail(tradeId);

  return (
    <Modal
      opened={!!tradeId}
      onClose={onClose}
      centered
      size="md"
      radius="lg"
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      transitionProps={{ transition: "pop", duration: 220 }}
      title={
        <span className="text-base font-semibold tracking-tight text-[#101828]">
          Listing Details
        </span>
      }
      classNames={{
        body: "!pt-2",
        header: "!border-b !border-gray-100 !pb-3",
        content: "!shadow-[0_24px_60px_-20px_rgba(16,24,40,0.25)]",
      }}
    >
      {isLoading ? (
        <div className="flex flex-col gap-3 py-2">
          <Skeleton height={64} radius="md" />
          <Skeleton height={72} radius="md" />
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} height={40} radius="sm" />
            ))}
          </div>
        </div>
      ) : isError ? (
        <EmptyState
          tone="error"
          compact
          title="Couldn't load this listing"
          description="The listing details failed to load."
        />
      ) : data ? (
        <Body trade={data} />
      ) : (
        <EmptyState
          compact
          title="Listing not found"
          description="We couldn't locate this listing."
        />
      )}
    </Modal>
  );
};
