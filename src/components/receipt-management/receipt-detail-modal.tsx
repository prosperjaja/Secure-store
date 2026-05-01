"use client";

import { Modal, Skeleton } from "@mantine/core";
import clsx from "clsx";
import { motion } from "framer-motion";
import { ReceiptItem } from "iconsax-reactjs";
import { useReceiptDetail } from "../../hooks/receipts/use-receipt-detail";
import { ReceiptListItem } from "../../api/types/receipts";
import { EmptyState } from "../shared/empty-state";

interface ReceiptDetailModalProps {
  receiptId: string | null;
  onClose: () => void;
}

const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; ring: string; dot: string }
> = {
  ACTIVE: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#067647]/15",
    dot: "bg-[#12B76A]",
  },
  PARTIALLY_WITHDRAWN: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#B54708]/15",
    dot: "bg-[#B54708]",
  },
  PLEDGED: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#5925DC]",
    ring: "ring-[#5925DC]/15",
    dot: "bg-[#5925DC]",
  },
  LIEN: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#B42318]/15",
    dot: "bg-[#F04438]",
  },
  WITHDRAWN: {
    bg: "bg-[#F9FAFB]",
    text: "text-[#475467]",
    ring: "ring-[#475467]/15",
    dot: "bg-[#667085]",
  },
  CANCELLED: {
    bg: "bg-[#F9FAFB]",
    text: "text-[#475467]",
    ring: "ring-[#475467]/15",
    dot: "bg-[#667085]",
  },
  EXPIRED: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#B42318]/15",
    dot: "bg-[#F04438]",
  },
  TRADED: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#4A3AFF]",
    ring: "ring-[#4A3AFF]/15",
    dot: "bg-[#4A3AFF]",
  },
};

const prettyStatus = (raw?: string) =>
  (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());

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
    <span className="text-sm font-semibold text-[#101828]">{value}</span>
  </div>
);

const Body = ({ receipt }: { receipt: ReceiptListItem }) => {
  const status =
    STATUS_STYLES[receipt.status?.toUpperCase()] ?? STATUS_STYLES.WITHDRAWN;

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
              <ReceiptItem size={20} color="#3850d9" variant="Bold" />
            </span>
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
                Receipt No.
              </span>
              <span className="text-base font-bold text-[#101828] tracking-tight">
                {receipt.receiptNumber}
              </span>
            </div>
          </div>
          <span
            className={clsx(
              "inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full ring-1 ring-inset",
              status.bg,
              status.ring
            )}
          >
            <span className={clsx("w-1.5 h-1.5 rounded-full", status.dot)} />
            <span className={clsx("text-xs font-semibold", status.text)}>
              {prettyStatus(receipt.status)}
            </span>
          </span>
        </div>
      </div>

      {/* Details grid */}
      <div className="rounded-xl border border-gray-100 p-4 grid grid-cols-2 gap-x-4 gap-y-4">
        <Field
          label="Commodity"
          value={receipt.commodity ?? receipt.commodityName ?? "—"}
        />
        <Field
          label="Quantity"
          value={
            <span className="tabular-nums">
              {receipt.quantity?.toLocaleString() ?? "—"}
              {receipt.unit ? ` ${receipt.unit}` : ""}
            </span>
          }
        />
        {receipt.grade && <Field label="Grade" value={receipt.grade} />}
        {receipt.warehouse && (
          <Field label="Warehouse" value={receipt.warehouse} />
        )}
        {receipt.dateOfDeposit && (
          <Field
            label="Date of Deposit"
            value={new Date(receipt.dateOfDeposit).toLocaleDateString()}
          />
        )}
        {receipt.expiryDate && (
          <Field
            label="Expiry Date"
            value={new Date(receipt.expiryDate).toLocaleDateString()}
          />
        )}
      </div>
    </motion.div>
  );
};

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
      radius="lg"
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      transitionProps={{ transition: "pop", duration: 220 }}
      title={
        <span className="text-base font-semibold tracking-tight text-[#101828]">
          Receipt Details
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
