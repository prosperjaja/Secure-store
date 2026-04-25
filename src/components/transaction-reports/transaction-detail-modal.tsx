"use client";

import { Modal, Skeleton } from "@mantine/core";
import clsx from "clsx";

import { useTransactionDetail } from "../../hooks/transactions/use-transaction-detail";
import { TransactionDetail } from "../../api/types/transactions";
import { EmptyState } from "../shared/empty-state";

interface TransactionDetailModalProps {
  transactionId: string | null;
  onClose: () => void;
}

const STATUS_STYLES: Record<string, string> = {
  COMPLETED: "bg-[#dcfce6] text-[#067647]",
  APPROVED: "bg-[#dcfce6] text-[#067647]",
  PENDING: "bg-[#FEF6EE] text-[#B54708]",
  PENDING_PAYMENT: "bg-[#FEF6EE] text-[#B54708]",
  REJECTED: "bg-[#FEF3F2] text-[#F04438]",
  CANCELLED: "bg-gray-100 text-gray-600",
};

const TYPE_STYLES: Record<string, string> = {
  DEPOSIT: "bg-[#EFF6FF] text-[#1D4ED8]",
  WITHDRAWAL: "bg-[#ECFDF3] text-[#067647]",
  LOAN: "bg-[#F4F3FF] text-[#5925DC]",
  PLEDGE: "bg-[#FEF6EE] text-[#B54708]",
  LIEN: "bg-[#FEF3F2] text-[#F04438]",
  TRADE: "bg-[#F4F3FF] text-[#4A3AFF]",
  FEE_PAYMENT: "bg-gray-100 text-gray-600",
};

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatMoney = (amount: number) =>
  new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(amount);

const pretty = (raw?: string) =>
  (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());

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

const Body = ({ txn }: { txn: TransactionDetail }) => {
  const typeKey = txn.type?.toUpperCase() ?? "";
  const statusKey = txn.status?.toUpperCase() ?? "";

  return (
    <div className="flex flex-col gap-1">
      <Row
        label="Type"
        value={
          <span
            className={clsx(
              "text-xs font-medium rounded-full px-2 py-0.5 inline-block",
              TYPE_STYLES[typeKey] ?? "bg-gray-100 text-gray-600"
            )}
          >
            {pretty(txn.type)}
          </span>
        }
      />
      {txn.status && (
        <Row
          label="Status"
          value={
            <span
              className={clsx(
                "text-xs font-medium rounded-full px-2 py-0.5 inline-block",
                STATUS_STYLES[statusKey] ?? "bg-gray-100 text-gray-600"
              )}
            >
              {pretty(txn.status)}
            </span>
          }
        />
      )}
      <Row label="Transaction ID" value={txn.id} />
      {txn.reference && <Row label="Reference" value={txn.reference} />}
      {txn.receiptNumber && (
        <Row label="Receipt" value={txn.receiptNumber} />
      )}
      {txn.commodity && <Row label="Commodity" value={txn.commodity} />}
      {typeof txn.quantity === "number" && (
        <Row label="Quantity" value={txn.quantity.toLocaleString()} />
      )}
      <Row label="Amount" value={`₦ ${formatMoney(txn.amount)}`} />
      <Row label="Date" value={formatDate(txn.date)} />
    </div>
  );
};

export const TransactionDetailModal = ({
  transactionId,
  onClose,
}: TransactionDetailModalProps) => {
  const { data, isLoading, isError } = useTransactionDetail(transactionId);

  return (
    <Modal
      opened={!!transactionId}
      onClose={onClose}
      centered
      size="md"
      radius="md"
      title={
        <span className="text-base font-semibold text-[#101828]">
          Transaction Details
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
          title="Couldn't load this transaction"
          description="The transaction details failed to load."
        />
      ) : data ? (
        <Body txn={data} />
      ) : (
        <EmptyState
          compact
          title="Transaction not found"
          description="We couldn't locate this transaction."
        />
      )}
    </Modal>
  );
};
