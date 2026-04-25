"use client";

import clsx from "clsx";
import { Skeleton, Table } from "@mantine/core";
import { Eye, Printer } from "iconsax-reactjs";
import { FaDownload } from "react-icons/fa6";

import { ReceiptListItem } from "../../api/types/receipts";
import { EmptyState } from "../shared/empty-state";
import { formatUnit } from "../request-withdrawal/fee-utils";

interface CommodityMgmntTableProps {
  receipts: ReceiptListItem[];
  isLoading: boolean;
  isError: boolean;
  search: string;
  fallbackUnit?: string;
  fallbackCommodityName?: string;
}

const STATUS_STYLES: Record<
  string,
  { pill: string; dot: string; label: string }
> = {
  ACTIVE: {
    pill: "bg-[#ECFDF3] text-[#12B76A]",
    dot: "bg-[#12B76A]",
    label: "text-[#12B76A]",
  },
  PLEDGED: {
    pill: "bg-[#F4F3FF] text-[#5925DC]",
    dot: "bg-[#5925DC]",
    label: "text-[#5925DC]",
  },
  LIEN: {
    pill: "bg-[#FEF5F3] text-[#F04438]",
    dot: "bg-[#F04438]",
    label: "text-[#F04438]",
  },
  WITHDRAWN: {
    pill: "bg-[#F9FAFB] text-[#667085]",
    dot: "bg-[#667085]",
    label: "text-[#667085]",
  },
  EXPIRED: {
    pill: "bg-[#FEF5F3] text-[#F04438]",
    dot: "bg-[#F04438]",
    label: "text-[#F04438]",
  },
  CANCELLED: {
    pill: "bg-[#F9FAFB] text-[#667085]",
    dot: "bg-[#667085]",
    label: "text-[#667085]",
  },
  TRADED: {
    pill: "bg-[#F4F3FF] text-[#4A3AFF]",
    dot: "bg-[#4A3AFF]",
    label: "text-[#4A3AFF]",
  },
  PARTIALLY_WITHDRAWN: {
    pill: "bg-[#FFFAEB] text-[#B54708]",
    dot: "bg-[#B54708]",
    label: "text-[#B54708]",
  },
};

const prettyStatus = (raw?: string) =>
  (raw ?? "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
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

export const CommodityMgmntTable = ({
  receipts,
  isLoading,
  isError,
  search,
  fallbackUnit,
  fallbackCommodityName,
}: CommodityMgmntTableProps) => {
  if (isError) {
    return (
      <EmptyState
        tone="error"
        title="Couldn't load receipts"
        description="Something went wrong while fetching receipts for this commodity."
      />
    );
  }

  if (!isLoading && receipts.length === 0) {
    return (
      <EmptyState
        title={search ? "No receipts match your search" : "No receipts yet"}
        description={
          search
            ? "Try a different keyword or clear the search."
            : "Deposits you make against this commodity will show up here."
        }
      />
    );
  }

  const thead = (
    <Table.Tr>
      <Table.Th className="!text-xs !font-semibold !text-[#101828] !uppercase">
        Commodity
      </Table.Th>
      <Table.Th className="!text-xs !font-semibold !text-[#101828] !uppercase">
        Quantity
      </Table.Th>
      <Table.Th className="!text-xs !font-semibold !text-[#101828] !uppercase">
        Warehouse
      </Table.Th>
      <Table.Th className="!text-xs !font-semibold !text-[#101828] !uppercase">
        Receipt ID
      </Table.Th>
      <Table.Th className="!text-xs !font-semibold !text-[#101828] !uppercase">
        Deposit Date
      </Table.Th>
      <Table.Th className="!text-xs !font-semibold !text-[#101828] !uppercase">
        Status
      </Table.Th>
      <Table.Th className="!text-xs !font-semibold !text-[#101828] !uppercase">
        Action
      </Table.Th>
    </Table.Tr>
  );

  const rows = receipts.map((item) => {
    const status = item.status?.toUpperCase() ?? "";
    const style = STATUS_STYLES[status] ?? STATUS_STYLES.CANCELLED;
    const unit = formatUnit(item.unit ?? fallbackUnit);
    return (
      <Table.Tr key={item.id} className="hover:bg-[#F9FAFB]">
        <Table.Td>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium text-[#101828]">
              {item.commodity ??
                item.commodityName ??
                fallbackCommodityName ??
                "—"}
            </span>
            {item.grade && (
              <span className="text-xs text-[#667085]">{item.grade}</span>
            )}
          </div>
        </Table.Td>
        <Table.Td>
          <span className="text-sm font-medium text-[#101828]">
            {item.quantity?.toLocaleString() ?? 0}
            {unit ? ` ${unit}` : ""}
          </span>
        </Table.Td>
        <Table.Td>
          <span className="text-sm text-[#667085]">
            {item.warehouse ?? "—"}
          </span>
        </Table.Td>
        <Table.Td>
          <span className="text-sm font-medium text-[#101828]">
            {item.receiptNumber}
          </span>
        </Table.Td>
        <Table.Td>
          <span className="text-sm text-[#667085]">
            {formatDate(item.dateOfDeposit)}
          </span>
        </Table.Td>
        <Table.Td>
          <span
            className={clsx(
              "flex items-center gap-1.5 py-0.5 px-2 rounded-2xl w-fit",
              style.pill
            )}
          >
            <span className={clsx("w-1.5 h-1.5 rounded-full", style.dot)} />
            <span className={clsx("text-sm font-medium", style.label)}>
              {prettyStatus(item.status)}
            </span>
          </span>
        </Table.Td>
        <Table.Td>
          <span className="flex items-center gap-2">
            <button className="p-1.5 hover:bg-[#F3F4F6] rounded transition-colors">
              <Eye color="#667085" size={18} />
            </button>
            <button className="p-1.5 hover:bg-[#F3F4F6] rounded transition-colors">
              <FaDownload color="#667085" size={16} />
            </button>
            <button className="p-1.5 hover:bg-[#F3F4F6] rounded transition-colors">
              <Printer color="#667085" size={18} />
            </button>
          </span>
        </Table.Td>
      </Table.Tr>
    );
  });

  return (
    <div className="flex flex-col overflow-hidden">
      <Table
        highlightOnHover
        verticalSpacing="md"
        horizontalSpacing="lg"
        classNames={{
          thead: "bg-[#F9FAFB] border-b border-[#E5E7EB]",
          tbody: "bg-white",
        }}
      >
        <Table.Thead>{thead}</Table.Thead>
        <Table.Tbody>{isLoading ? <SkeletonRows /> : rows}</Table.Tbody>
      </Table>
    </div>
  );
};
