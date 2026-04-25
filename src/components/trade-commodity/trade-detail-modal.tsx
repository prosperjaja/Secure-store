"use client";

import { Modal, Skeleton } from "@mantine/core";
import clsx from "clsx";

import { useTradeDetail } from "../../hooks/trades/use-trade-detail";
import { TradeDetail } from "../../api/types/trades";
import { EmptyState } from "../shared/empty-state";
import { formatMoney, formatPersonName } from "./trade-helpers";
import { formatUnit } from "../request-withdrawal/fee-utils";

interface TradeDetailModalProps {
  tradeId: string | null;
  onClose: () => void;
}

const STATUS_STYLES: Record<string, string> = {
  LISTED: "bg-[#ECFDF3] text-[#067647]",
  OPEN: "bg-[#ECFDF3] text-[#067647]",
  PENDING: "bg-[#FEF6EE] text-[#B54708]",
  SETTLED: "bg-[#F4F3FF] text-[#5925DC]",
  COMPLETED: "bg-[#F4F3FF] text-[#5925DC]",
  CANCELLED: "bg-gray-100 text-gray-600",
  EXPIRED: "bg-gray-100 text-gray-600",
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

const Row = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex items-start justify-between gap-4 py-2 border-b border-[#F2F4F7] last:border-0">
    <span className="text-xs font-medium text-[#667085] uppercase tracking-wide">
      {label}
    </span>
    <span className="text-sm font-medium text-[#101828] text-right break-all">
      {value}
    </span>
  </div>
);

const Body = ({ trade }: { trade: TradeDetail }) => {
  const status = trade.status?.toUpperCase() ?? "";
  const unit = formatUnit(trade.receipt?.unit);

  return (
    <div className="flex flex-col gap-1">
      <Row
        label="Status"
        value={
          <span
            className={clsx(
              "text-xs font-medium rounded-full px-2 py-0.5 inline-block",
              STATUS_STYLES[status] ?? "bg-gray-100 text-gray-600"
            )}
          >
            {trade.status ?? "—"}
          </span>
        }
      />
      <Row label="Reference" value={trade.reference} />
      <Row label="Listing ID" value={trade.id} />
      {trade.receipt?.receiptNumber && (
        <Row label="Receipt" value={trade.receipt.receiptNumber} />
      )}
      {trade.receipt?.commodity && (
        <Row label="Commodity" value={trade.receipt.commodity} />
      )}
      {trade.receipt?.warehouse && (
        <Row label="Warehouse" value={trade.receipt.warehouse} />
      )}
      <Row
        label="Quantity"
        value={
          <>
            {trade.quantity.toLocaleString()}
            {unit ? ` ${unit}` : ""}
          </>
        }
      />
      <Row label="Price per unit" value={formatMoney(trade.pricePerUnit)} />
      <Row label="Total price" value={formatMoney(trade.totalPrice)} />
      <Row label="Seller" value={formatPersonName(trade.seller)} />
      <Row
        label="Buyer"
        value={
          trade.buyer ? formatPersonName(trade.buyer) : "Awaiting buyer"
        }
      />
      <Row label="Created" value={formatDate(trade.createdAt)} />
      {trade.settledAt && (
        <Row label="Settled" value={formatDate(trade.settledAt)} />
      )}
    </div>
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
      radius="md"
      title={
        <span className="text-base font-semibold text-[#101828]">
          Listing Details
        </span>
      }
      classNames={{ body: "!pt-2" }}
    >
      {isLoading ? (
        <div className="flex flex-col gap-2 py-2">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Skeleton key={idx} height={24} radius="sm" />
          ))}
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
