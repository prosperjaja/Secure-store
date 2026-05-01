"use client";

import clsx from "clsx";
import { Skeleton, Table } from "@mantine/core";
import { Eye, Printer } from "iconsax-reactjs";
import { FaDownload } from "react-icons/fa6";
import { motion } from "framer-motion";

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
  { pill: string; dot: string; label: string; ring: string }
> = {
  ACTIVE: {
    pill: "bg-[#ECFDF3]",
    dot: "bg-[#12B76A]",
    label: "text-[#067647]",
    ring: "ring-[#067647]/15",
  },
  PLEDGED: {
    pill: "bg-[#F4F3FF]",
    dot: "bg-[#5925DC]",
    label: "text-[#5925DC]",
    ring: "ring-[#5925DC]/15",
  },
  LIEN: {
    pill: "bg-[#FEF3F2]",
    dot: "bg-[#F04438]",
    label: "text-[#B42318]",
    ring: "ring-[#B42318]/15",
  },
  WITHDRAWN: {
    pill: "bg-[#F9FAFB]",
    dot: "bg-[#667085]",
    label: "text-[#475467]",
    ring: "ring-[#475467]/15",
  },
  EXPIRED: {
    pill: "bg-[#FEF3F2]",
    dot: "bg-[#F04438]",
    label: "text-[#B42318]",
    ring: "ring-[#B42318]/15",
  },
  CANCELLED: {
    pill: "bg-[#F9FAFB]",
    dot: "bg-[#667085]",
    label: "text-[#475467]",
    ring: "ring-[#475467]/15",
  },
  TRADED: {
    pill: "bg-[#F4F3FF]",
    dot: "bg-[#4A3AFF]",
    label: "text-[#4A3AFF]",
    ring: "ring-[#4A3AFF]/15",
  },
  PARTIALLY_WITHDRAWN: {
    pill: "bg-[#FFFAEB]",
    dot: "bg-[#B54708]",
    label: "text-[#B54708]",
    ring: "ring-[#B54708]/15",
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
    className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#475467] hover:bg-[#F4F3FF] hover:text-[#5925DC] transition-colors duration-150"
  >
    {children}
  </button>
);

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
      <Table.Th className="!text-[11px] !font-semibold !text-[#475467] !uppercase !tracking-wider">
        Commodity
      </Table.Th>
      <Table.Th className="!text-[11px] !font-semibold !text-[#475467] !uppercase !tracking-wider">
        Quantity
      </Table.Th>
      <Table.Th className="!text-[11px] !font-semibold !text-[#475467] !uppercase !tracking-wider">
        Warehouse
      </Table.Th>
      <Table.Th className="!text-[11px] !font-semibold !text-[#475467] !uppercase !tracking-wider">
        Receipt ID
      </Table.Th>
      <Table.Th className="!text-[11px] !font-semibold !text-[#475467] !uppercase !tracking-wider">
        Deposit Date
      </Table.Th>
      <Table.Th className="!text-[11px] !font-semibold !text-[#475467] !uppercase !tracking-wider">
        Status
      </Table.Th>
      <Table.Th className="!text-[11px] !font-semibold !text-[#475467] !uppercase !tracking-wider">
        Action
      </Table.Th>
    </Table.Tr>
  );

  const rows = receipts.map((item) => {
    const status = item.status?.toUpperCase() ?? "";
    const style = STATUS_STYLES[status] ?? STATUS_STYLES.CANCELLED;
    const unit = formatUnit(item.unit ?? fallbackUnit);
    return (
      <Table.Tr key={item.id} className="group">
        <Table.Td>
          <div className="flex flex-col gap-0.5">
            <span className="inline-flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-1 h-5 rounded-full bg-gradient-to-b from-[#3850d9] to-[#7a4cff] opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
              <span className="text-sm font-semibold text-[#101828]">
                {item.commodity ??
                  item.commodityName ??
                  fallbackCommodityName ??
                  "—"}
              </span>
            </span>
            {item.grade && (
              <span className="text-xs text-[#667085] pl-3">{item.grade}</span>
            )}
          </div>
        </Table.Td>
        <Table.Td>
          <span className="text-sm font-semibold text-[#101828] tabular-nums">
            {item.quantity?.toLocaleString() ?? 0}
            {unit ? ` ${unit}` : ""}
          </span>
        </Table.Td>
        <Table.Td>
          <span className="text-sm text-[#475467]">
            {item.warehouse ?? "—"}
          </span>
        </Table.Td>
        <Table.Td>
          <span className="text-sm font-semibold text-[#101828] tracking-tight">
            {item.receiptNumber}
          </span>
        </Table.Td>
        <Table.Td>
          <span className="text-sm text-[#475467]">
            {formatDate(item.dateOfDeposit)}
          </span>
        </Table.Td>
        <Table.Td>
          <span
            className={clsx(
              "inline-flex items-center gap-1.5 py-0.5 px-2 rounded-full ring-1 ring-inset w-fit",
              style.pill,
              style.ring
            )}
          >
            <span className={clsx("w-1.5 h-1.5 rounded-full", style.dot)} />
            <span className={clsx("text-xs font-semibold", style.label)}>
              {prettyStatus(item.status)}
            </span>
          </span>
        </Table.Td>
        <Table.Td>
          <span className="flex items-center gap-1">
            <ActionIcon label="View">
              <Eye color="currentColor" size={16} />
            </ActionIcon>
            <ActionIcon label="Download">
              <FaDownload color="currentColor" size={13} />
            </ActionIcon>
            <ActionIcon label="Print">
              <Printer color="currentColor" size={16} />
            </ActionIcon>
          </span>
        </Table.Td>
      </Table.Tr>
    );
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col overflow-hidden bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.06)]"
    >
      <Table
        highlightOnHover
        verticalSpacing="md"
        horizontalSpacing="lg"
        striped
        stripedColor="#FCFBFF"
        highlightOnHoverColor="#F4F3FF"
        classNames={{
          thead: "!bg-[#FAFAFB] border-b border-gray-100",
          tbody: "bg-white",
        }}
        styles={{
          th: { position: "sticky", top: 0, zIndex: 1 },
        }}
      >
        <Table.Thead>{thead}</Table.Thead>
        <Table.Tbody>{isLoading ? <SkeletonRows /> : rows}</Table.Tbody>
      </Table>
    </motion.div>
  );
};
