"use client";

import { useMemo } from "react";
import clsx from "clsx";
import { Checkbox, Skeleton, Table } from "@mantine/core";
import {
  ArrowLeft,
  ArrowRight,
  Filter,
  SearchNormal,
} from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { TextInput } from "../ui/mantine/TextInput";
import { useReceipts } from "../../hooks/receipts/use-receipts";
import { ReceiptListItem } from "../../api/types/receipts";
import { useReceiptStats } from "../../hooks/receipts/use-receipt-stats";
import { ReceiptTab } from "./search-tabs";
import { EmptyState } from "../shared/empty-state";

interface ReceiptMgmntTableProps {
  tab: ReceiptTab;
  search: string;
  onSearchChange: (value: string) => void;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onView: (receiptId: string) => void;
}

const TAB_TO_STATUS: Record<ReceiptTab, string | undefined> = {
  all: undefined,
  active: "ACTIVE",
  pledged: "PLEDGED",
  withdrawn: "WITHDRAWN",
};

const STATUS_STYLES: Record<
  string,
  { dot: string; text: string; bg: string }
> = {
  ACTIVE: { dot: "bg-[#12B76A]", text: "text-[#12B76A]", bg: "bg-green-50" },
  PARTIALLY_WITHDRAWN: {
    dot: "bg-[#B54708]",
    text: "text-[#B54708]",
    bg: "bg-[#FFFAEB]",
  },
  PLEDGED: {
    dot: "bg-[#5925DC]",
    text: "text-[#5925DC]",
    bg: "bg-[#F4F3FF]",
  },
  LIEN: { dot: "bg-[#F04438]", text: "text-[#F04438]", bg: "bg-[#FEF5F3]" },
  WITHDRAWN: {
    dot: "bg-[#667085]",
    text: "text-[#667085]",
    bg: "bg-[#F9FAFB]",
  },
  EXPIRED: {
    dot: "bg-[#F04438]",
    text: "text-[#F04438]",
    bg: "bg-[#FEF5F3]",
  },
  CANCELLED: {
    dot: "bg-[#667085]",
    text: "text-[#667085]",
    bg: "bg-[#F9FAFB]",
  },
  TRADED: {
    dot: "bg-[#4A3AFF]",
    text: "text-[#4A3AFF]",
    bg: "bg-[#F4F3FF]",
  },
};

const prettyStatus = (raw: string) =>
  raw
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());

const StatusPill = ({ status }: { status: string }) => {
  const style =
    STATUS_STYLES[status?.toUpperCase()] ?? {
      dot: "bg-[#667085]",
      text: "text-[#667085]",
      bg: "bg-[#F9FAFB]",
    };
  return (
    <span
      className={clsx(
        "flex items-center gap-1.5 py-0.5 px-2 rounded-2xl w-fit",
        style.bg
      )}
    >
      <span className={clsx("w-1.5 h-1.5 rounded-full", style.dot)} />
      <span className={clsx("text-sm font-medium", style.text)}>
        {prettyStatus(status ?? "")}
      </span>
    </span>
  );
};

const SkeletonRows = ({ count = 6 }: { count?: number }) =>
  Array.from({ length: count }).map((_, idx) => (
    <Table.Tr key={`sk-${idx}`}>
      {Array.from({ length: 7 }).map((__, i) => (
        <Table.Td key={i}>
          <Skeleton height={14} radius="sm" />
        </Table.Td>
      ))}
    </Table.Tr>
  ));

export const ReceiptMgmntTable = ({
  tab,
  search,
  onSearchChange,
  page,
  pageSize,
  onPageChange,
  onView,
}: ReceiptMgmntTableProps) => {
  const statusParam = TAB_TO_STATUS[tab];

  const { data: stats } = useReceiptStats();
  const { data, isLoading, isError, isFetching } = useReceipts({
    status: statusParam,
    page,
    limit: pageSize,
    search: search || undefined,
  });

  const items = useMemo(() => data?.items ?? [], [data]);
  const pagination = data?.pagination;
  const isEmpty = !isLoading && !isError && items.length === 0;

  const hasNextPage = pagination
    ? page < (pagination.totalPages ?? 1)
    : items.length === pageSize;
  const hasPreviousPage = page > 1;

  const headerCount =
    tab === "all"
      ? stats?.totalIssued
      : tab === "pledged"
      ? stats?.totalPledged
      : tab === "withdrawn"
      ? stats?.totalWithdrawn
      : undefined;

  const head = (
    <Table.Tr>
      <Table.Th>
        <Checkbox
          classNames={{ input: "cursor-pointer" }}
          size="xs"
          disabled
        />
      </Table.Th>
      <Table.Th className="!text-xs !font-medium !text-[#475467]">
        Receipt
      </Table.Th>
      <Table.Th className="!text-xs !font-medium !text-[#475467]">
        Status
      </Table.Th>
      <Table.Th className="!text-xs !font-medium !text-[#475467]">
        Item
      </Table.Th>
      <Table.Th className="!text-xs !font-medium !text-[#475467]">
        Quantity
      </Table.Th>
      <Table.Th className="!text-xs !font-medium !text-[#475467]">
        Warehouse
      </Table.Th>
      <Table.Th className="!text-xs !font-medium !text-[#475467]">
        Date
      </Table.Th>
      <Table.Th className="!text-xs !font-medium !text-[#475467]">
        Quick Action
      </Table.Th>
    </Table.Tr>
  );

  const renderRow = (item: ReceiptListItem) => (
    <Table.Tr key={item.id}>
      <Table.Td>
        <Checkbox classNames={{ input: "cursor-pointer" }} size="xs" />
      </Table.Td>
      <Table.Td>
        <span className="text-sm font-medium text-[#101828]">
          {item.receiptNumber}
        </span>
      </Table.Td>
      <Table.Td>
        <StatusPill status={item.status} />
      </Table.Td>
      <Table.Td>
        <span className="text-sm text-[#667085]">{item.commodityName}</span>
      </Table.Td>
      <Table.Td>
        <span className="text-sm text-[#667085]">
          {item.quantity?.toLocaleString() ?? 0}
          {item.unit ? ` ${item.unit}` : ""}
        </span>
      </Table.Td>
      <Table.Td>
        <span className="text-sm text-[#667085]">
          {item.warehouse ?? "—"}
        </span>
      </Table.Td>
      <Table.Td>
        <span className="text-sm text-[#667085]">
          {item.dateOfDeposit
            ? new Date(item.dateOfDeposit).toLocaleDateString()
            : "—"}
        </span>
      </Table.Td>
      <Table.Td>
        <button
          type="button"
          onClick={() => onView(item.id)}
          className="text-sm font-medium text-[#344054] hover:text-[#5925DC] transition-colors cursor-pointer"
        >
          View
        </button>
      </Table.Td>
    </Table.Tr>
  );

  return (
    <div className="flex-1 flex flex-col gap-4 bg-white rounded-xl border border-[#EAECF0] overflow-hidden">
      <div className="flex items-center justify-between p-5 border-b border-[#EAECF0]">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold text-[#101828]">
            {tab === "all"
              ? "All receipts"
              : `${prettyStatus(tab)} receipts`}
          </h3>
          {typeof headerCount === "number" && (
            <span className="bg-[#F9F5FF] text-[#6941C6] text-xs font-medium px-2 py-0.5 rounded-full">
              {headerCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <TextInput
            variant="default"
            placeholder="Search receipt"
            leftSection={<SearchNormal size={18} color="#667085" />}
            w={250}
            classNames={{ input: "!h-9 !pl-10 !text-sm" }}
            value={search}
            onChange={(e) => onSearchChange(e.currentTarget.value)}
          />
          <Button
            variant="default"
            size="sm"
            classNames={{
              root: "!rounded-lg !border-[#D0D5DD] cursor-pointer",
            }}
          >
            <Filter size={18} color="#344054" />
            <span className="text-sm font-medium text-[#344054]">Filter</span>
          </Button>
        </div>
      </div>

      {isError ? (
        <EmptyState
          tone="error"
          title="Couldn't load receipts"
          description="Something went wrong while fetching your receipts."
        />
      ) : isEmpty ? (
        <EmptyState
          title={
            search
              ? "No receipts match your search"
              : tab === "all"
              ? "No receipts yet"
              : `No ${prettyStatus(tab).toLowerCase()} receipts`
          }
          description={
            search
              ? "Try a different keyword or clear the search to see all receipts."
              : "New receipts will appear here once they are issued."
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <Table
            highlightOnHover
            verticalSpacing="md"
            horizontalSpacing="lg"
            classNames={{
              thead: "bg-[#F9FAFB]",
              tbody: clsx("bg-white", isFetching && "opacity-70"),
            }}
          >
            <Table.Thead>{head}</Table.Thead>
            <Table.Tbody>
              {isLoading ? (
                <SkeletonRows count={pageSize} />
              ) : (
                items.map(renderRow)
              )}
            </Table.Tbody>
          </Table>
        </div>
      )}

      <div className="flex items-center justify-between p-4 border-t border-[#EAECF0]">
        <button
          type="button"
          disabled={!hasPreviousPage || isLoading}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className="flex items-center gap-2 px-4 py-2 border border-[#D0D5DD] rounded-lg text-sm font-medium text-[#344054] hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          <ArrowLeft size={18} color="#344054" />
          Previous
        </button>
        <div className="text-sm font-medium text-[#667085]">
          Page <span className="text-[#101828]">{page}</span>
        </div>
        <button
          type="button"
          disabled={!hasNextPage || isLoading}
          onClick={() => onPageChange(page + 1)}
          className="flex items-center gap-2 px-4 py-2 border border-[#D0D5DD] rounded-lg text-sm font-medium text-[#344054] hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          Next
          <ArrowRight size={18} color="#344054" />
        </button>
      </div>
    </div>
  );
};
