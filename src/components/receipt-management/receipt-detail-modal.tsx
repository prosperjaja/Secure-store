"use client";

import { Modal, Skeleton } from "@mantine/core";
import clsx from "clsx";
import { useReceiptDetail } from "../../hooks/receipts/use-receipt-detail";
import { ReceiptListItem } from "../../api/types/receipts";
import { EmptyState } from "../shared/empty-state";

interface ReceiptDetailModalProps {
  receiptId: string | null;
  onClose: () => void;
}

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-[#dcfce6] text-[#067647]",
  PARTIALLY_WITHDRAWN: "bg-[#fef3c7] text-[#B54708]",
  PLEDGED: "bg-[#fef3c7] text-[#B54708]",
  LIEN: "bg-[#fde8e8] text-[#d92d20]",
  WITHDRAWN: "bg-gray-100 text-gray-600",
  CANCELLED: "bg-gray-100 text-gray-600",
  EXPIRED: "bg-gray-100 text-gray-600",
  TRADED: "bg-[#ecf1fd] text-[#4A3AFF]",
};

const prettyStatus = (raw?: string) =>
  (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());

const Row = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex items-start justify-between gap-4 py-2 border-b border-[#F2F4F7] last:border-0">
    <span className="text-xs font-medium text-[#667085] uppercase tracking-wide">
      {label}
    </span>
    <span className="text-sm font-medium text-[#101828] text-right">
      {value}
    </span>
  </div>
);

const Body = ({ receipt }: { receipt: ReceiptListItem }) => (
  <div className="flex flex-col gap-1">
    <Row label="Receipt No." value={receipt.receiptNumber} />
    <Row
      label="Commodity"
      value={receipt.commodity ?? receipt.commodityName ?? "—"}
    />
    <Row
      label="Quantity"
      value={
        <>
          {receipt.quantity?.toLocaleString() ?? "—"}
          {receipt.unit ? ` ${receipt.unit}` : ""}
        </>
      }
    />
    {receipt.grade && <Row label="Grade" value={receipt.grade} />}
    {receipt.warehouse && (
      <Row label="Warehouse" value={receipt.warehouse} />
    )}
    {receipt.dateOfDeposit && (
      <Row
        label="Date of Deposit"
        value={new Date(receipt.dateOfDeposit).toLocaleDateString()}
      />
    )}
    {receipt.expiryDate && (
      <Row
        label="Expiry Date"
        value={new Date(receipt.expiryDate).toLocaleDateString()}
      />
    )}
    <Row
      label="Status"
      value={
        <span
          className={clsx(
            "text-xs font-medium rounded-full px-2 py-0.5 inline-block",
            STATUS_STYLES[receipt.status?.toUpperCase()] ??
              "bg-gray-100 text-gray-600"
          )}
        >
          {prettyStatus(receipt.status)}
        </span>
      }
    />
  </div>
);

export const ReceiptDetailModal = ({
  receiptId,
  onClose,
}: ReceiptDetailModalProps) => {
  const { data, isLoading, isError } = useReceiptDetail(receiptId);

  return (
    <Modal
      opened={!!receiptId}
      onClose={onClose}
      centered
      size="md"
      radius="md"
      title={
        <span className="text-base font-semibold text-[#101828]">
          Receipt Details
        </span>
      }
      classNames={{ body: "!pt-2" }}
    >
      {isLoading ? (
        <div className="flex flex-col gap-2 py-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} height={24} radius="sm" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          tone="error"
          compact
          title="Couldn't load this receipt"
          description="The receipt details failed to load."
        />
      ) : data ? (
        <Body receipt={data} />
      ) : (
        <EmptyState
          compact
          title="Receipt not found"
          description="We couldn't locate this receipt."
        />
      )}
    </Modal>
  );
};
