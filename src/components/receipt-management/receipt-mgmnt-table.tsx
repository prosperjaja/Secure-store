"use client";

import clsx from "clsx";
import { Checkbox, Skeleton, Table } from "@mantine/core";
import { ArrowLeft, ArrowRight, Filter, SearchNormal } from "iconsax-reactjs";
import { motion } from "framer-motion";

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

/**
 * Server-side status filter sent to /receipts?status=…
 *
 * Backend now accepts the tab keys directly:
 *   ALL       → all non-SPLIT receipts (omit the param entirely)
 *   ACTIVE    → status=ACTIVE only
 *   LIENED    → PENDING_APPROVAL + HELD_WITHDRAWAL + HELD_LOAN + HELD_TRADE
 *   CANCELLED → terminal-closed (WITHDRAWN, TRADED_OUT, SEIZED, EXPIRED, CANCELLED)
 *
 * No more client-side narrowing — the server returns exactly the rows for
 * the tab.
 */
const TAB_TO_STATUS: Record<ReceiptTab, string | undefined> = {
  all: undefined,
  active: "ACTIVE",
  liened: "LIENED",
  cancelled: "CANCELLED",
};

const STATUS_STYLES: Record<
  string,
  { dot: string; text: string; bg: string; ring: string }
> = {
  ACTIVE: {
    dot: "bg-[#12B76A]",
    text: "text-[#067647]",
    bg: "bg-[#ECFDF3]",
    ring: "ring-[#067647]/15",
  },
  PENDING_APPROVAL: {
    dot: "bg-[#F79009]",
    text: "text-[#B54708]",
    bg: "bg-[#FFFAEB]",
    ring: "ring-[#B54708]/15",
  },
  PARTIALLY_WITHDRAWN: {
    dot: "bg-[#B54708]",
    text: "text-[#B54708]",
    bg: "bg-[#FFFAEB]",
    ring: "ring-[#B54708]/15",
  },
  PLEDGED: {
    dot: "bg-[#5925DC]",
    text: "text-[#5925DC]",
    bg: "bg-[#F4F3FF]",
    ring: "ring-[#5925DC]/15",
  },
  HELD_LOAN: {
    dot: "bg-[#5925DC]",
    text: "text-[#5925DC]",
    bg: "bg-[#F4F3FF]",
    ring: "ring-[#5925DC]/15",
  },
  HELD_TRADE: {
    dot: "bg-[#4A3AFF]",
    text: "text-[#4A3AFF]",
    bg: "bg-[#F4F3FF]",
    ring: "ring-[#4A3AFF]/15",
  },
  HELD_WITHDRAWAL: {
    dot: "bg-[#F79009]",
    text: "text-[#B54708]",
    bg: "bg-[#FFFAEB]",
    ring: "ring-[#B54708]/15",
  },
  LIEN: {
    dot: "bg-[#F04438]",
    text: "text-[#B42318]",
    bg: "bg-[#FEF3F2]",
    ring: "ring-[#B42318]/15",
  },
  WITHDRAWN: {
    dot: "bg-[#667085]",
    text: "text-[#475467]",
    bg: "bg-[#F9FAFB]",
    ring: "ring-[#475467]/15",
  },
  EXPIRED: {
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
  TRADED: {
    dot: "bg-[#4A3AFF]",
    text: "text-[#4A3AFF]",
    bg: "bg-[#F4F3FF]",
    ring: "ring-[#4A3AFF]/15",
  },
};

const prettyStatus = (raw: string) =>
  raw
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());

const StatusPill = ({ status }: { status: string }) => {
  const style = STATUS_STYLES[status?.toUpperCase()] ?? {
    dot: "bg-[#667085]",
    text: "text-[#475467]",
    bg: "bg-[#F9FAFB]",
    ring: "ring-[#475467]/15",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 py-0.5 px-2 rounded-full w-fit ring-1 ring-inset",
        style.bg,
        style.ring,
      )}
    >
      <span className={clsx("w-1.5 h-1.5 rounded-full", style.dot)} />
      <span className={clsx("text-xs font-semibold", style.text)}>
        {prettyStatus(status ?? "")}
      </span>
    </span>
  );
};

const SkeletonRows = ({ count = 6 }: { count?: number }) =>
  Array.from({ length: count }).map((_, idx) => (
    <Table.Tr key={`sk-${idx}`}>
      {Array.from({ length: 8 }).map((__, i) => (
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

  // Backend already filtered by tab → straight read.
  const items = data?.items ?? [];

  const pagination = data?.pagination;
  const isEmpty = !isLoading && !isError && items.length === 0;

  const hasNextPage = pagination
    ? page < (pagination.totalPages ?? 1)
    : items.length === pageSize;
  const hasPreviousPage = page > 1;

  // Prefer the new byGroup counts; fall back to the legacy aliases.
  const headerCount =
    tab === "all"
      ? (stats?.total ?? stats?.totalIssued)
      : tab === "active"
        ? (stats?.byGroup?.active ?? stats?.totalActive)
        : tab === "liened"
          ? (stats?.byGroup?.liened ?? stats?.totalPledged)
          : stats?.byGroup?.cancelled;

  const head = (
    <Table.Tr>
      <Table.Th style={{ width: 44 }}>
        <Checkbox classNames={{ input: "cursor-pointer" }} size="xs" disabled />
      </Table.Th>
      <Table.Th className="!text-[11px] !font-semibold !text-[#475467] !uppercase !tracking-wider">
        Receipt
      </Table.Th>
      <Table.Th className="!text-[11px] !font-semibold !text-[#475467] !uppercase !tracking-wider">
        Status
      </Table.Th>
      <Table.Th className="!text-[11px] !font-semibold !text-[#475467] !uppercase !tracking-wider">
        Item
      </Table.Th>
      <Table.Th className="!text-[11px] !font-semibold !text-[#475467] !uppercase !tracking-wider">
        Quantity
      </Table.Th>
      <Table.Th className="!text-[11px] !font-semibold !text-[#475467] !uppercase !tracking-wider">
        Warehouse
      </Table.Th>
      <Table.Th className="!text-[11px] !font-semibold !text-[#475467] !uppercase !tracking-wider">
        Date
      </Table.Th>
      <Table.Th className="!text-[11px] !font-semibold !text-[#475467] !uppercase !tracking-wider">
        Quick Action
      </Table.Th>
    </Table.Tr>
  );

  const renderRow = (item: ReceiptListItem) => (
    <Table.Tr key={item.id} className="group">
      <Table.Td>
        <Checkbox classNames={{ input: "cursor-pointer" }} size="xs" />
      </Table.Td>
      <Table.Td>
        <span className="inline-flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-1 h-5 rounded-full bg-gradient-to-b from-[#3850d9] to-[#7a4cff] opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
          <span className="text-sm font-semibold text-[#101828] tracking-tight">
            {item.receiptNumber}
          </span>
        </span>
      </Table.Td>
      <Table.Td>
        <div className="flex flex-col gap-1 items-start">
          <StatusPill status={item.status} />
          {item.request && (
            <span
              className="inline-flex items-center gap-1 py-0.5 px-2 rounded-full text-[10px] font-semibold text-[#475467] bg-[#F2F4F7] ring-1 ring-inset ring-[#475467]/15"
              title={
                item.request.reference
                  ? `${prettyStatus(item.request.kind)} ${item.request.reference}`
                  : prettyStatus(item.request.kind)
              }
            >
              {prettyStatus(item.request.kind)}
              {item.request.status
                ? ` · ${prettyStatus(item.request.status)}`
                : ""}
            </span>
          )}
        </div>
      </Table.Td>
      <Table.Td>
        <span className="text-sm text-[#475467] font-medium">
          {item.commodityName}
        </span>
      </Table.Td>
      <Table.Td>
        <span className="text-sm text-[#475467] tabular-nums font-medium">
          {item.quantity?.toLocaleString() ?? 0}
          {item.unit ? ` ${item.unit}` : ""}
        </span>
      </Table.Td>
      <Table.Td>
        <span className="text-sm text-[#475467]">
          {item.warehouseName ?? item.warehouse ?? "—"}
        </span>
      </Table.Td>
      <Table.Td>
        <span className="text-sm text-[#475467]">
          {(() => {
            const raw = item.depositDate ?? item.dateOfDeposit ?? item.createdAt;
            if (!raw) return "—";
            const d = new Date(raw);
            return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString();
          })()}
        </span>
      </Table.Td>
      <Table.Td>
        <button
          type="button"
          onClick={() => onView(item.id)}
          className="inline-flex items-center gap-1 text-sm font-semibold text-[#475467] hover:text-[#5925DC] transition-colors cursor-pointer"
        >
          View
          <ArrowRight
            size={14}
            color="currentColor"
            className="opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0 transition-all duration-200"
          />
        </button>
      </Table.Td>
    </Table.Tr>
  );

  return (
    <div className="flex-1 flex flex-col bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.06)] overflow-hidden">
      <div className="relative flex items-center justify-between p-5 border-b border-gray-100 bg-gradient-to-r from-white via-[#FAFAFC] to-[#F4F3FF]/40">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold tracking-tight text-[#101828]">
            {tab === "all" ? "All receipts" : `${prettyStatus(tab)} receipts`}
          </h3>
          {typeof headerCount === "number" && (
            <span className="bg-[#F9F5FF] text-[#6941C6] text-xs font-semibold px-2 py-0.5 rounded-full ring-1 ring-inset ring-[#6941C6]/10 tabular-nums">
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
              root: "!rounded-lg !border-[#D0D5DD] cursor-pointer hover:!bg-gray-50 transition-colors",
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
        <motion.div
          key={`${tab}-${page}-${search}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-x-auto receipt-table"
        >
          <Table
            highlightOnHover
            verticalSpacing="md"
            horizontalSpacing="lg"
            striped
            stripedColor="#FCFBFF"
            highlightOnHoverColor="#F4F3FF"
            classNames={{
              thead: "!bg-[#FAFAFB]",
              tbody: clsx(
                "bg-white transition-opacity duration-200",
                isFetching && "opacity-60",
              ),
            }}
            styles={{
              th: { position: "sticky", top: 0, zIndex: 1 },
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
        </motion.div>
      )}

      <div className="flex items-center justify-between p-4 border-t border-gray-100 bg-gradient-to-r from-[#FAFAFB] via-white to-[#FAFAFB]">
        <button
          type="button"
          disabled={!hasPreviousPage || isLoading}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className="flex items-center gap-2 px-4 py-2 border border-gray-200 bg-white rounded-lg text-sm font-semibold text-[#344054] hover:bg-gray-50 hover:border-gray-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
        >
          <ArrowLeft size={16} color="#344054" />
          Previous
        </button>
        <div className="text-sm font-medium text-[#667085]">
          Page{" "}
          <span className="text-[#101828] font-semibold tabular-nums">
            {page}
          </span>
          {pagination?.totalPages ? (
            <>
              {" "}
              of{" "}
              <span className="text-[#101828] font-semibold tabular-nums">
                {pagination.totalPages}
              </span>
            </>
          ) : null}
        </div>
        <button
          type="button"
          disabled={!hasNextPage || isLoading}
          onClick={() => onPageChange(page + 1)}
          className="flex items-center gap-2 px-4 py-2 border border-gray-200 bg-white rounded-lg text-sm font-semibold text-[#344054] hover:bg-gray-50 hover:border-gray-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
        >
          Next
          <ArrowRight size={16} color="#344054" />
        </button>
      </div>
    </div>
  );
};
