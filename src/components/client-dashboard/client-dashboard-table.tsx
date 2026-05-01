"use client";

import { useMemo, useState } from "react";
import { Eye, Printer, SearchNormal } from "iconsax-reactjs";
import { Skeleton, Table } from "@mantine/core";
import { FaDownload } from "react-icons/fa6";
import clsx from "clsx";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";

import { TextInput } from "../ui/mantine/TextInput";
import { Button } from "../ui/mantine/button";
import { useReceipts } from "../../hooks/receipts/use-receipts";
import { ReceiptListItem } from "../../api/types/receipts";
import { EmptyState } from "../shared/empty-state";

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-[#dcfce6] text-[#067647] ring-1 ring-inset ring-[#067647]/10",
  PARTIALLY_WITHDRAWN: "bg-[#fef3c7] text-[#B54708] ring-1 ring-inset ring-[#B54708]/10",
  PLEDGED: "bg-[#fef3c7] text-[#B54708] ring-1 ring-inset ring-[#B54708]/10",
  LIEN: "bg-[#fde8e8] text-[#d92d20] ring-1 ring-inset ring-[#d92d20]/10",
  WITHDRAWN: "bg-gray-100 text-gray-600 ring-1 ring-inset ring-gray-500/10",
  CANCELLED: "bg-gray-100 text-gray-600 ring-1 ring-inset ring-gray-500/10",
  EXPIRED: "bg-gray-100 text-gray-600 ring-1 ring-inset ring-gray-500/10",
  TRADED: "bg-[#ecf1fd] text-[#4A3AFF] ring-1 ring-inset ring-[#4A3AFF]/10",
};

const prettyStatus = (raw: string) =>
  raw
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());

const Header = () => (
  <Table.Tr>
    <Table.Th>RECEIPT</Table.Th>
    <Table.Th>ITEM</Table.Th>
    <Table.Th>QUANTITY</Table.Th>
    <Table.Th>DATE</Table.Th>
    <Table.Th>STATUS</Table.Th>
    <Table.Th>ACTION</Table.Th>
  </Table.Tr>
);

const ActionIcon = ({
  children,
  label,
}: {
  children: React.ReactNode;
  label: string;
}) => (
  <button
    type="button"
    aria-label={label}
    className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#0E1C43] hover:bg-[#F4F3FF] hover:text-[#4A3AFF] transition-colors duration-150"
  >
    {children}
  </button>
);

const Row = ({ item }: { item: ReceiptListItem }) => (
  <Table.Tr className="group">
    <Table.Td>
      <span className="inline-flex items-center gap-2">
        <span className="inline-flex items-center justify-center w-1 h-5 rounded-full bg-gradient-to-b from-[#3850d9] to-[#7a4cff] opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
        <span className="text-sm font-semibold text-[#0E1C43] tracking-tight">
          {item.receiptNumber}
        </span>
      </span>
    </Table.Td>
    <Table.Td>
      <span className="text-sm font-medium text-[#0E1C43]">
        {item.commodity ?? item.commodityName ?? "—"}
      </span>
    </Table.Td>
    <Table.Td>
      <span className="text-sm font-medium text-[#0E1C43] tabular-nums">
        {item.quantity} {item.unit ?? ""}
      </span>
    </Table.Td>
    <Table.Td>
      <span className="text-sm font-medium text-[#475467]">
        {item.dateOfDeposit
          ? new Date(item.dateOfDeposit).toLocaleDateString()
          : "—"}
      </span>
    </Table.Td>
    <Table.Td>
      <span
        className={clsx(
          "text-[11px] font-semibold rounded-full px-2 py-0.5 inline-flex items-center gap-1",
          STATUS_STYLES[item.status?.toUpperCase()] ??
            "bg-gray-100 text-gray-600 ring-1 ring-inset ring-gray-500/10",
        )}
      >
        <span
          className="w-1.5 h-1.5 rounded-full bg-current opacity-70"
          aria-hidden
        />
        {prettyStatus(item.status ?? "")}
      </span>
    </Table.Td>
    <Table.Td>
      <span className="flex items-center gap-1">
        <ActionIcon label="View">
          <Eye color="currentColor" size={15} />
        </ActionIcon>
        <ActionIcon label="Download">
          <FaDownload color="currentColor" size={13} />
        </ActionIcon>
        <ActionIcon label="Print">
          <Printer color="currentColor" size={15} />
        </ActionIcon>
      </span>
    </Table.Td>
  </Table.Tr>
);

const SkeletonRows = () =>
  Array.from({ length: 5 }).map((_, idx) => (
    <Table.Tr key={`sk-${idx}`}>
      {Array.from({ length: 6 }).map((__, i) => (
        <Table.Td key={i}>
          <Skeleton height={14} radius="sm" />
        </Table.Td>
      ))}
    </Table.Tr>
  ));

export const ClientDashboardTable = () => {
  const { push } = useRouter();
  const [search, setSearch] = useState("");
  const { data, isLoading, isError } = useReceipts({
    limit: 10,
    search: search || undefined,
  });

  const items = useMemo(() => data?.items ?? [], [data]);
  const isEmpty = !isLoading && !isError && items.length === 0;

  return (
    <div className="flex-1 flex flex-col gap-3 p-4 bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-auto">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-base font-semibold tracking-tight text-[#0E1C43]">
            Recent Receipts
          </h3>
          <p className="text-xs text-[#667085]">
            Latest warehouse receipt activity
          </p>
        </div>
        <div className="flex items-center gap-2">
          <TextInput
            variant="default"
            placeholder="Search here"
            rightSection={<SearchNormal size={16} color="#0E1C43" />}
            miw={250}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
          />
          <Button
            variant="primary"
            size="md"
            onClick={() => push("/receipt-management")}
          >
            View All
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
          title="No receipts yet"
          description="New warehouse receipts will appear here as deposits are recorded."
        />
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <Table
            highlightOnHover
            verticalSpacing="md"
            striped
            stripedColor="#FCFBFF"
            highlightOnHoverColor="#F4F3FF"
            classNames={{
              thead:
                "bg-[#FAFAFB] !text-[#475467] !text-xs !font-semibold !tracking-wider border-b border-gray-100",
              tbody: "bg-white !w-full",
              tr: "transition-colors duration-150",
            }}
          >
            <Table.Thead>
              <Header />
            </Table.Thead>
            <Table.Tbody>
              {isLoading ? (
                <SkeletonRows />
              ) : (
                items
                  ?.slice(0, 10)
                  ?.map((item) => <Row key={item.id} item={item} />)
              )}
            </Table.Tbody>
          </Table>
        </motion.div>
      )}
    </div>
  );
};
