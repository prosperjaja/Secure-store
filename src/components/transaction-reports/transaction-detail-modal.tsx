"use client";

import { Modal, Skeleton } from "@mantine/core";
import clsx from "clsx";
import { motion } from "framer-motion";
import { Receipt21 } from "iconsax-reactjs";

import { useTransactionDetail } from "../../hooks/transactions/use-transaction-detail";
import { TransactionDetail } from "../../api/types/transactions";
import { EmptyState } from "../shared/empty-state";

interface TransactionDetailModalProps {
  transactionId: string | null;
  onClose: () => void;
}

const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; ring: string; dot: string }
> = {
  COMPLETED: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#067647]/15",
    dot: "bg-[#12B76A]",
  },
  APPROVED: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#067647]/15",
    dot: "bg-[#12B76A]",
  },
  PENDING: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#B54708]/15",
    dot: "bg-[#F79009]",
  },
  PENDING_PAYMENT: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#B54708]/15",
    dot: "bg-[#F79009]",
  },
  REJECTED: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#B42318]/15",
    dot: "bg-[#F04438]",
  },
  CANCELLED: {
    bg: "bg-[#F9FAFB]",
    text: "text-[#475467]",
    ring: "ring-[#475467]/15",
    dot: "bg-[#667085]",
  },
};

const TYPE_STYLES: Record<
  string,
  { bg: string; text: string; ring: string }
> = {
  DEPOSIT: {
    bg: "bg-[#EEF2FF]",
    text: "text-[#1D4ED8]",
    ring: "ring-[#1D4ED8]/15",
  },
  WITHDRAWAL: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#067647]/15",
  },
  LOAN: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#5925DC]",
    ring: "ring-[#5925DC]/15",
  },
  PLEDGE: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#B54708]/15",
  },
  LIEN: {
    bg: "bg-[#FEF3F2]",
    text: "text-[#B42318]",
    ring: "ring-[#B42318]/15",
  },
  TRADE: {
    bg: "bg-[#F4F3FF]",
    text: "text-[#4A3AFF]",
    ring: "ring-[#4A3AFF]/15",
  },
  FEE_PAYMENT: {
    bg: "bg-[#F9FAFB]",
    text: "text-[#475467]",
    ring: "ring-[#475467]/15",
  },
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

const Body = ({ txn }: { txn: TransactionDetail }) => {
  const typeKey = txn.type?.toUpperCase() ?? "";
  const statusKey = txn.status?.toUpperCase() ?? "";
  const status = STATUS_STYLES[statusKey] ?? STATUS_STYLES.CANCELLED;
  const typeStyle = TYPE_STYLES[typeKey] ?? TYPE_STYLES.FEE_PAYMENT;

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
              <Receipt21 size={20} color="#3850d9" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
                Transaction
              </span>
              <span className="text-sm font-bold text-[#101828] tracking-tight break-all">
                {txn.reference ?? txn.id}
              </span>
            </div>
          </div>
          {txn.status && (
            <span
              className={clsx(
                "inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full ring-1 ring-inset",
                status.bg,
                status.ring
              )}
            >
              <span className={clsx("w-1.5 h-1.5 rounded-full", status.dot)} />
              <span className={clsx("text-xs font-semibold", status.text)}>
                {pretty(txn.status)}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Amount band */}
      <div
        className="relative overflow-hidden rounded-xl p-4 text-white shadow-[0_14px_38px_-18px_rgba(40,30,160,0.45)]"
        style={{
          backgroundImage:
            "radial-gradient(at 12% 28%, rgba(123,76,255,0.55) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.55) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
        }}
      >
        <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-[#7a4cff]/30 blur-3xl" />
        <div className="relative flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/70">
              Amount
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-sm text-white/80">₦</span>
              <span className="text-2xl font-bold tabular-nums bg-gradient-to-r from-white to-emerald-200 bg-clip-text text-transparent">
                {formatMoney(txn.amount)}
              </span>
            </div>
          </div>
          <span
            className={clsx(
              "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ring-1 ring-inset",
              typeStyle.bg,
              typeStyle.text,
              typeStyle.ring
            )}
          >
            {pretty(txn.type)}
          </span>
        </div>
      </div>

      {/* Details grid */}
      <div className="rounded-xl border border-gray-100 p-4 grid grid-cols-2 gap-x-4 gap-y-4">
        <Field
          label="Transaction ID"
          value={
            <span className="text-xs font-mono text-[#101828] break-all">
              {txn.id}
            </span>
          }
        />
        {txn.reference && <Field label="Reference" value={txn.reference} />}
        {txn.receiptNumber && (
          <Field label="Receipt" value={txn.receiptNumber} />
        )}
        {txn.commodity && <Field label="Commodity" value={txn.commodity} />}
        {typeof txn.quantity === "number" && (
          <Field
            label="Quantity"
            value={
              <span className="tabular-nums">
                {txn.quantity.toLocaleString()}
              </span>
            }
          />
        )}
        <Field label="Date" value={formatDate(txn.date)} />
      </div>
    </motion.div>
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
      radius="lg"
      overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
      transitionProps={{ transition: "pop", duration: 220 }}
      title={
        <span className="text-base font-semibold tracking-tight text-[#101828]">
          Transaction Details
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
