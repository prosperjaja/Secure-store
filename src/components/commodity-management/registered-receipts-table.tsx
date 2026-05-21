"use client";

import { Checkbox, Menu } from "@mantine/core";
import { More, ArrowLeft, ArrowRight } from "iconsax-reactjs";
import clsx from "clsx";
import { motion } from "framer-motion";

import { ManagerListMeta } from "@/src/api/types/managers";

interface Receipt {
  id: string;
  /** Raw UUID for the receipt-detail endpoint. */
  rawId?: string;
  receiptId: string;
  name: string;
  commodity: string;
  quantity: number | string;
  netWeight: string;
  grade: number | string;
  dateIssued: string;
  status: string;
}

interface RegisteredReceiptsTableProps {
  receipts: Receipt[];
  loading?: boolean;
  meta?: ManagerListMeta;
  page?: number;
  onPageChange?: (page: number) => void;
  onView?: (receiptId: string) => void;
}

const STATUS_STYLES: Record<
  string,
  { pill: string; dot: string; ring: string; label: string }
> = {
  active: {
    pill: "bg-[#ECFDF3]",
    dot: "bg-[#12B76A]",
    ring: "ring-[#067647]/15",
    label: "text-[#067647]",
  },
  cancelled: {
    pill: "bg-[#FEF3F2]",
    dot: "bg-[#F04438]",
    ring: "ring-[#B42318]/15",
    label: "text-[#B42318]",
  },
  pledge: {
    pill: "bg-[#F4F3FF]",
    dot: "bg-[#5925DC]",
    ring: "ring-[#5925DC]/15",
    label: "text-[#5925DC]",
  },
};

const STATUS_FALLBACK = {
  pill: "bg-[#F9FAFB]",
  dot: "bg-[#667085]",
  ring: "ring-[#475467]/15",
  label: "text-[#475467]",
};

const GREEN = STATUS_STYLES.active;
const RED = STATUS_STYLES.cancelled;
const PURPLE = STATUS_STYLES.pledge;
const AMBER = {
  pill: "bg-[#FFFAEB]",
  dot: "bg-[#F79009]",
  ring: "ring-[#B54708]/15",
  label: "text-[#B54708]",
};

const styleFor = (raw?: string) => {
  const s = (raw ?? "").toUpperCase();
  if (["ACTIVE", "COMPLETED", "APPROVED"].includes(s)) return GREEN;
  if (["CANCELLED", "REJECTED", "EXPIRED"].includes(s)) return RED;
  if (
    ["PENDING", "PENDING_APPROVAL", "PAID_PENDING_APPROVAL"].includes(s)
  )
    return AMBER;
  if (["PLEDGE", "PLEDGED", "LIENED", "HELD_LOAN", "LOANED"].includes(s))
    return PURPLE;
  return STATUS_FALLBACK;
};

const prettyStatus = (raw?: string) =>
  raw
    ? raw
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/^\w/, (c) => c.toUpperCase())
    : "—";

export const RegisteredReceiptsTable = ({
  receipts,
  loading,
  meta,
  page = 1,
  onPageChange,
  onView,
}: RegisteredReceiptsTableProps) => {
  const totalPages = meta?.totalPages ?? 1;
  const canPrev = page > 1;
  const canNext = totalPages ? page < totalPages : false;
  const pageNumbers: (number | "...")[] =
    !totalPages || totalPages <= 7
      ? Array.from({ length: Math.max(totalPages, 1) }, (_, i) => i + 1)
      : ([1, 2, 3, "...", totalPages - 1, totalPages] as (number | "...")[]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.06)] overflow-hidden"
    >
      <div className="w-full min-w-0 overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead className="bg-[#FAFAFB] border-b border-gray-100 sticky top-0 z-10">
            <tr>
              <th className="px-6 py-3 text-left">
                <Checkbox size="xs" />
              </th>
              {[
                "Receipt ID",
                "Name",
                "Commodity",
                "Quantity",
                "Net weight(mt)",
                "Grade",
                "Date issued",
                "Status",
                "Action",
              ].map((label) => (
                <th
                  key={label}
                  className="px-6 py-3 text-left text-[11px] font-semibold text-[#475467] uppercase tracking-wider"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white">
            {loading ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <tr key={idx} className="border-b border-gray-100">
                  {Array.from({ length: 9 }).map((__, c) => (
                    <td key={c} className="px-6 py-4">
                      <div className="h-4 w-20 rounded bg-gray-100 animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : receipts.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="px-6 py-14 text-center text-sm text-[#667085]"
                >
                  No receipts found.
                </td>
              </tr>
            ) : (
              receipts.map((receipt, idx) => {
              const style = styleFor(receipt.status);
              return (
                <tr
                  key={receipt.id ?? idx}
                  className={clsx(
                    "group transition-colors duration-150 border-b border-gray-100 last:border-b-0",
                    idx % 2 === 1 && "bg-[#FCFBFF]",
                    "hover:!bg-[#F4F3FF]"
                  )}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Checkbox size="xs" />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-1 h-5 rounded-full bg-gradient-to-b from-[#3850d9] to-[#7a4cff] opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                      <span className="text-sm font-semibold text-[#101828] tracking-tight">
                        {receipt.receiptId}
                      </span>
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-[#475467]">
                    {receipt.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-[#475467]">
                    {receipt.commodity}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#475467] tabular-nums">
                    {receipt.quantity}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#475467] tabular-nums">
                    {receipt.netWeight}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#475467] tabular-nums">
                    {receipt.grade}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#475467]">
                    {receipt.dateIssued}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={clsx(
                        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold ring-1 ring-inset",
                        style.pill,
                        style.ring,
                        style.label
                      )}
                    >
                      <span
                        className={clsx("w-1.5 h-1.5 rounded-full", style.dot)}
                      />
                      {prettyStatus(receipt.status)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#475467]">
                    <Menu shadow="md" width={150}>
                      <Menu.Target>
                        <button className="p-1.5 hover:bg-[#F4F3FF] rounded-lg cursor-pointer transition-colors">
                          <More
                            size={16}
                            color="#475467"
                            className="rotate-90"
                          />
                        </button>
                      </Menu.Target>
                      <Menu.Dropdown>
                        <Menu.Item
                          onClick={() =>
                            onView?.(receipt.rawId ?? receipt.id)
                          }
                        >
                          View
                        </Menu.Item>
                        <Menu.Item>Edit</Menu.Item>
                        <Menu.Item>Cancel</Menu.Item>
                      </Menu.Dropdown>
                    </Menu>
                  </td>
                </tr>
              );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gradient-to-r from-[#FAFAFB] via-white to-[#FAFAFB]">
        <button
          onClick={() => canPrev && onPageChange?.(page - 1)}
          disabled={!canPrev}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#344054] hover:bg-gray-50 hover:border-gray-300 rounded-lg border border-gray-200 bg-white transition-all shadow-[0_1px_2px_rgba(16,24,40,0.04)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ArrowLeft size={16} color="#344054" />
          Previous
        </button>

        <div className="flex items-center gap-1.5">
          {pageNumbers.map((p, index) =>
            p === "..." ? (
              <span key={`e${index}`} className="px-2 text-[#475467]">
                …
              </span>
            ) : (
              <button
                key={p}
                onClick={() => onPageChange?.(p)}
                className={clsx(
                  "w-9 h-9 rounded-lg text-sm font-semibold transition-colors cursor-pointer tabular-nums",
                  p === page
                    ? "bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] text-white shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
                    : "text-[#475467] hover:bg-[#F4F3FF] hover:text-[#5925DC]"
                )}
              >
                {p}
              </button>
            )
          )}
        </div>

        <button
          onClick={() => canNext && onPageChange?.(page + 1)}
          disabled={!canNext}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#344054] hover:bg-gray-50 hover:border-gray-300 rounded-lg border border-gray-200 bg-white transition-all shadow-[0_1px_2px_rgba(16,24,40,0.04)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Next
          <ArrowRight size={16} color="#344054" />
        </button>
      </div>
    </motion.div>
  );
};
