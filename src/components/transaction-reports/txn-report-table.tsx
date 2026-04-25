"use client";

import { useMemo } from "react";
import { Skeleton, Table } from "@mantine/core";
import clsx from "clsx";
import { FaPrint } from "react-icons/fa6";
import { IoEyeOutline } from "react-icons/io5";
import { MdOutlineFileDownload } from "react-icons/md";

import { useTransactions } from "../../hooks/transactions/use-transactions";
import { TransactionType } from "./transaction-tabs";
import { TransactionRow } from "../../api/types/transactions";
import { EmptyState } from "../shared/empty-state";

interface TxnReportTableProps {
  filterType?: TransactionType;
  search?: string;
  page: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  onView: (id: string) => void;
}

const TAB_TO_BACKEND: Record<TransactionType, string | undefined> = {
  all: undefined,
  withdrawal: "WITHDRAWAL",
  deposit: "DEPOSIT",
  pledged: "PLEDGE",
};

const STATUS_STYLES: Record<string, string> = {
  COMPLETED: "bg-[#ECFDF3] text-[#12B76A]",
  APPROVED: "bg-[#ECFDF3] text-[#12B76A]",
  PENDING: "bg-[#FEF6EE] text-[#FDB022]",
  PENDING_PAYMENT: "bg-[#FEF6EE] text-[#FDB022]",
  REJECTED: "bg-[#FEF3F2] text-[#F04438]",
  CANCELLED: "bg-gray-100 text-gray-600",
};

const pretty = (raw?: string) =>
  (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());

const formatMoney = (amount?: number) =>
  typeof amount === "number"
    ? `₦${new Intl.NumberFormat("en-NG", {
        maximumFractionDigits: 2,
      }).format(amount)}`
    : "—";

const formatDate = (value?: string) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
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

export const TxnReportTable = ({
  filterType = "all",
  search = "",
  page,
  pageSize = 10,
  onPageChange,
  onView,
}: TxnReportTableProps) => {
  const backendType = TAB_TO_BACKEND[filterType];

  const { data, isLoading, isError, isFetching } = useTransactions({
    type: backendType,
    page,
    limit: pageSize,
  });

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
        t.warehouse,
        t.type,
        t.status,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q))
    );
  }, [data, search]);

  const pagination = data?.pagination;
  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? 0;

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

  const renderRow = (txn: TransactionRow) => (
    <Table.Tr key={txn.id}>
      <Table.Td className="font-medium">{txn.reference ?? txn.id}</Table.Td>
      <Table.Td>
        <span
          className={clsx(
            "px-2.5 py-1 rounded-full text-xs font-medium",
            STATUS_STYLES[txn.status?.toUpperCase() ?? ""] ??
              "bg-gray-100 text-gray-600"
          )}
        >
          {pretty(txn.status) || "—"}
        </span>
      </Table.Td>
      <Table.Td>{formatDate(txn.date)}</Table.Td>
      <Table.Td>{pretty(txn.type)}</Table.Td>
      <Table.Td>{txn.commodity ?? "—"}</Table.Td>
      <Table.Td>
        {typeof txn.quantity === "number" ? txn.quantity.toLocaleString() : "—"}
      </Table.Td>
      <Table.Td className="text-[#4F46E5]">
        {txn.receiptNumber ?? "—"}
      </Table.Td>
      <Table.Td className="font-semibold">{formatMoney(txn.amount)}</Table.Td>
      <Table.Td>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onView(txn.id)}
            className="p-1.5 hover:bg-[#F3F4F6] rounded transition-colors cursor-pointer"
            aria-label="View"
          >
            <IoEyeOutline size={18} color="#667085" />
          </button>
          <button
            type="button"
            className="p-1.5 hover:bg-[#F3F4F6] rounded transition-colors cursor-pointer"
            aria-label="Download"
          >
            <MdOutlineFileDownload size={18} color="#667085" />
          </button>
          <button
            type="button"
            className="p-1.5 hover:bg-[#F3F4F6] rounded transition-colors cursor-pointer"
            aria-label="Print"
          >
            <FaPrint size={16} color="#667085" />
          </button>
        </div>
      </Table.Td>
    </Table.Tr>
  );

  return (
    <div className="flex flex-col gap-4">
      <div
        className={clsx(
          "bg-white border border-[#E5E7EB] rounded-xl overflow-hidden",
          isFetching && "opacity-90"
        )}
      >
        <Table
          horizontalSpacing="md"
          verticalSpacing="md"
          styles={{
            th: {
              backgroundColor: "#F9FAFB",
              color: "#667085",
              fontWeight: 600,
              fontSize: "12px",
              textTransform: "uppercase",
              padding: "12px 16px",
              borderBottom: "1px solid #E5E7EB",
            },
            td: {
              color: "#101828",
              fontSize: "14px",
              padding: "16px",
              borderBottom: "1px solid #E5E7EB",
            },
          }}
        >
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Reference</Table.Th>
              <Table.Th>Status</Table.Th>
              <Table.Th>Date</Table.Th>
              <Table.Th>Type</Table.Th>
              <Table.Th>Commodity</Table.Th>
              <Table.Th>Quantity</Table.Th>
              <Table.Th>Receipt</Table.Th>
              <Table.Th>Amount</Table.Th>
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
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-[#667085]">
          {total > 0 ? (
            <>
              Showing{" "}
              <span className="font-medium text-[#101828]">
                {(page - 1) * pageSize + 1}
              </span>{" "}
              to{" "}
              <span className="font-medium text-[#101828]">
                {Math.min(page * pageSize, total)}
              </span>{" "}
              of{" "}
              <span className="font-medium text-[#101828]">{total}</span>{" "}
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
            className="px-3 py-2 border border-[#D0D5DD] rounded-lg text-sm font-medium text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            Previous
          </button>
          <span className="text-sm font-medium text-[#667085]">
            Page <span className="text-[#101828]">{page}</span> of{" "}
            <span className="text-[#101828]">{totalPages}</span>
          </span>
          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages || isLoading}
            className="px-3 py-2 border border-[#D0D5DD] rounded-lg text-sm font-medium text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};
