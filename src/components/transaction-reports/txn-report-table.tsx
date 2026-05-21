"use client";

import { useMemo } from "react";
import { Skeleton, Table } from "@mantine/core";
import clsx from "clsx";
import { FaPrint } from "react-icons/fa6";
import { IoEyeOutline } from "react-icons/io5";
import { MdOutlineFileDownload } from "react-icons/md";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "iconsax-reactjs";

import { useMeTransactions } from "../../hooks/me/use-me-transactions";
import { TransactionType } from "./transaction-tabs";
import {
  MeTransactionRow,
  MeTransactionType,
} from "../../api/types/me";
import { EmptyState } from "../shared/empty-state";
import { formatUnit } from "../request-withdrawal/fee-utils";

interface TxnReportTableProps {
  filterType?: TransactionType;
  search?: string;
  page: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  /** Detail modal needs both `type` and `id` — the new detail endpoint is
   *  GET /me/transactions/:type/:id. */
  onView: (type: MeTransactionType | string, id: string) => void;
}

const TAB_TO_BACKEND: Record<TransactionType, MeTransactionType | undefined> = {
  all: undefined,
  withdrawal: "WITHDRAWAL",
  deposit: "DEPOSIT",
  pledged: "PLEDGE",
  trade: "TRADE",
};

const STATUS_STYLES: Record<
  string,
  { dot: string; text: string; bg: string; ring: string }
> = {
  COMPLETED: {
    dot: "bg-[#12B76A]",
    text: "text-[#067647]",
    bg: "bg-[#ECFDF3]",
    ring: "ring-[#067647]/15",
  },
  APPROVED: {
    dot: "bg-[#12B76A]",
    text: "text-[#067647]",
    bg: "bg-[#ECFDF3]",
    ring: "ring-[#067647]/15",
  },
  PENDING: {
    dot: "bg-[#F79009]",
    text: "text-[#B54708]",
    bg: "bg-[#FFFAEB]",
    ring: "ring-[#B54708]/15",
  },
  PENDING_PAYMENT: {
    dot: "bg-[#F79009]",
    text: "text-[#B54708]",
    bg: "bg-[#FFFAEB]",
    ring: "ring-[#B54708]/15",
  },
  PENDING_APPROVAL: {
    dot: "bg-[#F79009]",
    text: "text-[#B54708]",
    bg: "bg-[#FFFAEB]",
    ring: "ring-[#B54708]/15",
  },
  REJECTED: {
    dot: "bg-[#F04438]",
    text: "text-[#B42318]",
    bg: "bg-[#FEF3F2]",
    ring: "ring-[#B42318]/15",
  },
  CANCELLED: {
    dot: "bg-[#667085]",
    text: "text-[#475467]",
    bg: "bg-[#F9FAFB]",
    ring: "ring-[#475467]/15",
  },
};

const TYPE_TONES: Record<
  string,
  { bg: string; text: string; ring: string }
> = {
  DEPOSIT: { bg: "bg-[#EEF2FF]", text: "text-[#1D4ED8]", ring: "ring-[#1D4ED8]/15" },
  WITHDRAWAL: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#067647]/15",
  },
  LOAN: { bg: "bg-[#F4F3FF]", text: "text-[#5925DC]", ring: "ring-[#5925DC]/15" },
  PLEDGE: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#B54708]/15",
  },
  TRADE: { bg: "bg-[#F4F3FF]", text: "text-[#4A3AFF]", ring: "ring-[#4A3AFF]/15" },
};

const COUNTERPARTY_TONES: Record<
  string,
  { bg: string; text: string; ring: string }
> = {
  BUY: { bg: "bg-[#ECFDF3]", text: "text-[#067647]", ring: "ring-[#067647]/15" },
  SELL: { bg: "bg-[#FEF3F2]", text: "text-[#B42318]", ring: "ring-[#B42318]/15" },
};

const pretty = (raw?: string | null) =>
  (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
};

const formatQuantity = (
  qty?: number | string | null,
  unit?: string | null
): string => {
  if (qty == null) return "—";
  const num =
    typeof qty === "number" ? qty.toLocaleString() : String(qty);
  const u = formatUnit(unit);
  return u ? `${num} ${u}` : num;
};

const SkeletonRows = ({ count = 5 }: { count?: number }) =>
  Array.from({ length: count }).map((_, idx) => (
    <Table.Tr key={`sk-${idx}`}>
      {Array.from({ length: 9 }).map((__, i) => (
        <Table.Td key={i}>
          <Skeleton height={14} radius="sm" />
        </Table.Td>
      ))}
    </Table.Tr>
  ));

const ActionIcon = ({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  onClick?: () => void;
}) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#475467] hover:bg-[#F4F3FF] hover:text-[#5925DC] transition-colors duration-150 cursor-pointer"
  >
    {children}
  </button>
);

export const TxnReportTable = ({
  filterType = "all",
  search = "",
  page,
  pageSize = 10,
  onPageChange,
  onView,
}: TxnReportTableProps) => {
  const backendType = TAB_TO_BACKEND[filterType];

  const { data, isLoading, isError, isFetching } = useMeTransactions({
    type: backendType,
    search: search.trim() || undefined,
    page,
    limit: pageSize,
  });

  // Server-side search is supported (and authoritative for paging), but we
  // also keep a defensive client-side narrowing for snappier feel while the
  // server response is in flight or for the search-during-typing case.
  const items = useMemo(() => {
    const list = data?.items ?? [];
    if (!search.trim()) return list;
    const q = search.trim().toLowerCase();
    return list.filter((t) =>
      [
        t.id,
        t.reference,
        t.receiptNumber,
        t.commodity,
        t.warehouseId,
        t.counterparty,
        t.type,
        t.status,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q))
    );
  }, [data, search]);

  const meta = data?.meta;
  const totalPages = meta?.totalPages ?? 1;
  const total = meta?.total ?? 0;

  if (isError) {
    return (
      <EmptyState
        tone="error"
        title="Couldn't load transactions"
        description="Something went wrong while fetching your transaction history."
      />
    );
  }

  if (!isLoading && items.length === 0) {
    return (
      <EmptyState
        title={
          search
            ? "No transactions match your search"
            : filterType === "all"
            ? "No transactions yet"
            : `No ${filterType} transactions yet`
        }
        description={
          search
            ? "Try a different keyword or clear the search."
            : "Activity on your receipts will show up here once it begins."
        }
      />
    );
  }

  const renderRow = (txn: MeTransactionRow) => {
    const statusKey = (txn.status ?? "").toUpperCase();
    const statusStyle =
      STATUS_STYLES[statusKey] ?? {
        dot: "bg-[#667085]",
        text: "text-[#475467]",
        bg: "bg-[#F9FAFB]",
        ring: "ring-[#475467]/15",
      };
    const typeKey = (txn.type ?? "").toUpperCase();
    const typeStyle = TYPE_TONES[typeKey];
    const counterpartyKey = (txn.counterparty ?? "").toUpperCase();
    const counterpartyStyle = COUNTERPARTY_TONES[counterpartyKey];

    return (
      <Table.Tr key={txn.id} className="group">
        <Table.Td>
          <span className="inline-flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-1 h-5 rounded-full bg-gradient-to-b from-[#3850d9] to-[#7a4cff] opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
            <span className="text-sm font-semibold text-[#101828] tracking-tight font-mono">
              {txn.reference ?? txn.id}
            </span>
          </span>
        </Table.Td>
        <Table.Td>
          {typeStyle ? (
            <span
              className={clsx(
                "inline-flex items-center px-2 py-0.5 rounded-full ring-1 ring-inset text-[10px] font-semibold",
                typeStyle.bg,
                typeStyle.text,
                typeStyle.ring
              )}
            >
              {pretty(txn.type)}
            </span>
          ) : (
            <span className="text-sm text-[#475467] font-medium">
              {pretty(txn.type)}
            </span>
          )}
        </Table.Td>
        <Table.Td>
          <span
            className={clsx(
              "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full ring-1 ring-inset",
              statusStyle.bg,
              statusStyle.ring
            )}
          >
            <span
              className={clsx("w-1.5 h-1.5 rounded-full", statusStyle.dot)}
            />
            <span className={clsx("text-xs font-semibold", statusStyle.text)}>
              {pretty(txn.status) || "—"}
            </span>
          </span>
        </Table.Td>
        <Table.Td>
          <span className="text-sm text-[#475467]">
            {txn.commodity ?? "—"}
          </span>
        </Table.Td>
        <Table.Td>
          <span className="text-sm text-[#475467] tabular-nums">
            {formatQuantity(txn.quantity, txn.unit)}
          </span>
        </Table.Td>
        <Table.Td>
          <span className="text-sm font-semibold text-[#5925DC] font-mono">
            {txn.receiptNumber ?? "—"}
          </span>
        </Table.Td>
        <Table.Td>
          {counterpartyStyle ? (
            <span
              className={clsx(
                "inline-flex items-center px-2 py-0.5 rounded-full ring-1 ring-inset text-[10px] font-bold",
                counterpartyStyle.bg,
                counterpartyStyle.text,
                counterpartyStyle.ring
              )}
            >
              {counterpartyKey}
            </span>
          ) : (
            <span className="text-sm text-[#475467]">
              {txn.counterparty ?? "—"}
            </span>
          )}
        </Table.Td>
        <Table.Td>
          <span className="text-sm text-[#475467]">{formatDate(txn.date)}</span>
        </Table.Td>
        <Table.Td>
          <div className="flex items-center gap-1">
            <ActionIcon label="View" onClick={() => onView(txn.type, txn.id)}>
              <IoEyeOutline size={16} />
            </ActionIcon>
            <ActionIcon label="Download">
              <MdOutlineFileDownload size={16} />
            </ActionIcon>
            <ActionIcon label="Print">
              <FaPrint size={14} />
            </ActionIcon>
          </div>
        </Table.Td>
      </Table.Tr>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <motion.div
        key={`${filterType}-${page}-${search}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className={clsx(
          "bg-white border border-gray-100 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.06)] overflow-hidden",
          isFetching && "opacity-90"
        )}
      >
        <Table
          highlightOnHover
          horizontalSpacing="md"
          verticalSpacing="md"
          striped
          stripedColor="#FCFBFF"
          highlightOnHoverColor="#F4F3FF"
          classNames={{
            thead: "!bg-[#FAFAFB]",
            tbody: "bg-white",
          }}
          styles={{
            th: {
              color: "#475467",
              fontWeight: 600,
              fontSize: "11px",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              padding: "12px 16px",
              borderBottom: "1px solid #F2F4F7",
              position: "sticky",
              top: 0,
              zIndex: 1,
            },
            td: {
              color: "#101828",
              fontSize: "14px",
              padding: "14px 16px",
              borderBottom: "1px solid #F2F4F7",
            },
          }}
        >
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Reference</Table.Th>
              <Table.Th>Type</Table.Th>
              <Table.Th>Status</Table.Th>
              <Table.Th>Commodity</Table.Th>
              <Table.Th>Quantity</Table.Th>
              <Table.Th>Receipt</Table.Th>
              <Table.Th>Counterparty</Table.Th>
              <Table.Th>Date</Table.Th>
              <Table.Th>Action</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {isLoading ? (
              <SkeletonRows count={pageSize} />
            ) : (
              items.map(renderRow)
            )}
          </Table.Tbody>
        </Table>
      </motion.div>

      <div className="flex items-center justify-between bg-white border border-gray-100 rounded-xl p-3 px-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="text-sm text-[#667085]">
          {total > 0 ? (
            <>
              Showing{" "}
              <span className="font-semibold text-[#101828] tabular-nums">
                {(page - 1) * pageSize + 1}
              </span>{" "}
              to{" "}
              <span className="font-semibold text-[#101828] tabular-nums">
                {Math.min(page * pageSize, total)}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-[#101828] tabular-nums">
                {total}
              </span>{" "}
              entries
            </>
          ) : (
            <>—</>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page <= 1 || isLoading}
            className="flex items-center gap-2 px-3 py-1.5 border border-gray-200 bg-white rounded-lg text-sm font-semibold text-[#344054] hover:bg-gray-50 hover:border-gray-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
          >
            <ArrowLeft size={14} color="#344054" />
            Previous
          </button>
          <span className="text-sm font-medium text-[#667085]">
            Page{" "}
            <span className="text-[#101828] font-semibold tabular-nums">
              {page}
            </span>{" "}
            of{" "}
            <span className="text-[#101828] font-semibold tabular-nums">
              {totalPages}
            </span>
          </span>
          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages || isLoading}
            className="flex items-center gap-2 px-3 py-1.5 border border-gray-200 bg-white rounded-lg text-sm font-semibold text-[#344054] hover:bg-gray-50 hover:border-gray-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
          >
            Next
            <ArrowRight size={14} color="#344054" />
          </button>
        </div>
      </div>
    </div>
  );
};
