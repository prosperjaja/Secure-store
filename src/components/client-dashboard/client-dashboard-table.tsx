"use client";

import { useMemo, useState } from "react";
import { Eye, Printer, SearchNormal } from "iconsax-reactjs";
import { Skeleton, Table } from "@mantine/core";
import { FaDownload } from "react-icons/fa6";
import clsx from "clsx";
import { useRouter } from "next/navigation";

import { TextInput } from "../ui/mantine/TextInput";
import { Button } from "../ui/mantine/button";
import { useReceipts } from "../../hooks/receipts/use-receipts";
import { ReceiptListItem } from "../../api/types/receipts";
import { EmptyState } from "../shared/empty-state";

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

const Row = ({ item }: { item: ReceiptListItem }) => (
  <Table.Tr>
    <Table.Td>
      <span className="text-sm font-medium text-[#0E1C43]">
        {item.receiptNumber}
      </span>
    </Table.Td>
    <Table.Td>
      <span className="text-sm font-medium text-[#0E1C43]">
        {item.commodity ?? item.commodityName ?? "—"}
      </span>
    </Table.Td>
    <Table.Td>
      <span className="text-sm font-medium text-[#0E1C43]">
        {item.quantity} {item.unit ?? ""}
      </span>
    </Table.Td>
    <Table.Td>
      <span className="text-sm font-medium text-[#0E1C43]">
        {item.dateOfDeposit
          ? new Date(item.dateOfDeposit).toLocaleDateString()
          : "—"}
      </span>
    </Table.Td>
    <Table.Td>
      <span
        className={clsx(
          "text-xs font-medium rounded-full px-2 py-0.5 inline-block",
          STATUS_STYLES[item.status?.toUpperCase()] ??
            "bg-gray-100 text-gray-600",
        )}
      >
        {prettyStatus(item.status ?? "")}
      </span>
    </Table.Td>
    <Table.Td>
      <span className="flex items-center gap-1.5">
        <Eye color="#0E1C43" size={16} />
        <FaDownload color="#0E1C43" size={16} />
        <Printer color="#0E1C43" size={16} />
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
    <div className="flex-1 flex flex-col gap-3 p-3 bg-white rounded-lg border border-gray-200 overflow-auto">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-[#0E1C43]">Recent Receipts</h3>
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
        <Table
          striped
          highlightOnHover
          withTableBorder
          verticalSpacing="md"
          classNames={{
            thead:
              "bg-[#F5F5F5] py-6 !text-[#475467] font-normal border-b border-[#E9E8FF] !w-full",
            tbody: "bg-white !w-full",
          }}
          stripedColor="#f5f5f6"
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
      )}
    </div>
  );
};
