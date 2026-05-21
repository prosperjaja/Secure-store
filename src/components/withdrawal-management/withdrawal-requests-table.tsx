"use client";

import { Checkbox, Menu } from "@mantine/core";
import {
  ArrowLeft,
  ArrowRight,
  More,
  Eye,
} from "iconsax-reactjs";
import clsx from "clsx";

import { ManagerListMeta } from "@/src/api/types/managers";
import { EmptyState } from "@/src/components/shared/empty-state";

interface WithdrawalRequest {
  id: string;
  receiptId: string;
  name: string;
  commodity: string;
  quantity: number | string;
  netWeight: string;
  grade: number | string;
  requestDate: string;
  status?: string;
}

interface WithdrawalRequestsTableProps {
  requests: WithdrawalRequest[];
  loading?: boolean;
  meta?: ManagerListMeta;
  page?: number;
  onPageChange?: (page: number) => void;
  onView?: (id: string) => void;
}

const GREEN = "text-[#067647] bg-[#ECFDF3] ring-[#067647]/15";
const AMBER = "text-[#B54708] bg-[#FFFAEB] ring-[#B54708]/15";
const RED = "text-[#B42318] bg-[#FEF3F2] ring-[#B42318]/15";
const PURPLE = "text-[#5925DC] bg-[#F4F3FF] ring-[#5925DC]/15";
const GREY = "text-[#475467] bg-[#F9FAFB] ring-[#475467]/15";

const styleFor = (raw?: string) => {
  const s = (raw ?? "").toUpperCase();
  if (["APPROVED", "COMPLETED", "ACTIVE", "PAID", "DISPATCHED"].includes(s))
    return GREEN;
  if (
    [
      "PENDING",
      "PENDING_APPROVAL",
      "PAID_PENDING_APPROVAL",
      "AWAITING_PAYMENT",
    ].includes(s)
  )
    return AMBER;
  if (["REJECTED", "CANCELLED", "FAILED", "EXPIRED"].includes(s)) return RED;
  if (["HELD_LOAN", "LIENED", "PLEDGED"].includes(s)) return PURPLE;
  return GREY;
};

const dotFor = (raw?: string) => {
  const s = (raw ?? "").toUpperCase();
  if (["APPROVED", "COMPLETED", "ACTIVE", "PAID", "DISPATCHED"].includes(s))
    return "bg-[#12B76A]";
  if (
    [
      "PENDING",
      "PENDING_APPROVAL",
      "PAID_PENDING_APPROVAL",
      "AWAITING_PAYMENT",
    ].includes(s)
  )
    return "bg-[#F79009]";
  if (["REJECTED", "CANCELLED", "FAILED", "EXPIRED"].includes(s))
    return "bg-[#F04438]";
  if (["HELD_LOAN", "LIENED", "PLEDGED"].includes(s)) return "bg-[#5925DC]";
  return "bg-[#667085]";
};

const prettyStatus = (raw?: string) =>
  raw
    ? raw
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/^\w/, (c) => c.toUpperCase())
    : "—";

export const WithdrawalRequestsTable = ({
  requests,
  loading,
  meta,
  page = 1,
  onPageChange,
  onView,
}: WithdrawalRequestsTableProps) => {
  const totalPages = meta?.totalPages ?? 1;
  const canPrev = page > 1;
  const canNext = totalPages ? page < totalPages : false;
  const pageNumbers: (number | "...")[] = (() => {
    if (!totalPages || totalPages <= 7)
      return Array.from({ length: Math.max(totalPages, 1) }, (_, i) => i + 1);
    const pages: (number | "...")[] = [1, 2, 3];
    if (page > 4) pages.push("...");
    if (page > 3 && page < totalPages - 2) pages.push(page);
    pages.push("...", totalPages - 1, totalPages);
    return Array.from(new Set(pages)) as (number | "...")[];
  })();

  return (
    <div className="w-full min-w-0 bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.06)] overflow-hidden">
      <div className="w-full min-w-0 overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead className="bg-[#FAFAFB] border-b border-gray-100">
            <tr>
              <th className="px-6 py-3 text-left">
                <Checkbox size="xs" />
              </th>
              {[
                "Receipt ID",
                "Name",
                "Commodity",
                "Quantity",
                "Net weight (mt)",
                "Grade",
                "Request date",
                "Status",
                "Action",
              ].map((h) => (
                <th
                  key={h}
                  className="px-6 py-3 text-left text-[11px] font-semibold text-[#475467] uppercase tracking-wider whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white">
            {loading ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <tr key={idx} className="border-b border-gray-100 last:border-0">
                  {Array.from({ length: 10 }).map((__, c) => (
                    <td key={c} className="px-6 py-4">
                      <div className="h-4 w-20 rounded bg-gray-100 animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : requests.length === 0 ? (
              <tr>
                <td colSpan={10}>
                  <EmptyState
                    title="No withdrawal requests"
                    description="Requests from your clients will appear here."
                  />
                </td>
              </tr>
            ) : (
              requests.map((request, idx) => (
                <tr
                  key={request.id ?? idx}
                  className={clsx(
                    "border-b border-gray-100 last:border-0 transition-colors hover:!bg-[#F4F3FF]",
                    idx % 2 === 1 && "bg-[#FCFBFF]"
                  )}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Checkbox size="xs" />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-[#101828]">
                    {request.receiptId}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-[#344054]">
                    {request.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#475467]">
                    {request.commodity}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#475467] tabular-nums">
                    {request.quantity}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#475467] tabular-nums">
                    {request.netWeight}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#475467] tabular-nums">
                    {request.grade}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#475467]">
                    {request.requestDate}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {request.status ? (
                      <span
                        className={clsx(
                          "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold ring-1 ring-inset",
                          styleFor(request.status)
                        )}
                      >
                        <span
                          className={clsx(
                            "w-1.5 h-1.5 rounded-full",
                            dotFor(request.status)
                          )}
                        />
                        {prettyStatus(request.status)}
                      </span>
                    ) : (
                      <span className="text-sm text-[#98A2B3]">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Menu
                      shadow="lg"
                      width={172}
                      radius="md"
                      position="bottom-end"
                      withArrow
                      transitionProps={{ transition: "pop", duration: 150 }}
                      classNames={{
                        dropdown:
                          "!p-1.5 !border !border-gray-100 !shadow-[0_16px_40px_-16px_rgba(16,24,40,0.28)]",
                        item: "!rounded-lg !text-sm !font-medium !text-[#344054] hover:!bg-[#F4F3FF] hover:!text-[#5925DC]",
                      }}
                    >
                      <Menu.Target>
                        <button
                          aria-label="Row actions"
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#667085] hover:bg-[#F4F3FF] hover:text-[#5925DC] transition-colors cursor-pointer"
                        >
                          <More
                            size={18}
                            color="currentColor"
                            className="rotate-90"
                          />
                        </button>
                      </Menu.Target>
                      <Menu.Dropdown>
                        <Menu.Label className="!text-[10px] !uppercase !tracking-wider !text-[#98A2B3]">
                          Actions
                        </Menu.Label>
                        <Menu.Item
                          leftSection={<Eye size={16} color="currentColor" />}
                          onClick={() => onView?.(request.id)}
                        >
                          View details
                        </Menu.Item>
                      </Menu.Dropdown>
                    </Menu>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gradient-to-r from-[#FAFAFB] via-white to-[#FAFAFB]">
        <button
          onClick={() => canPrev && onPageChange?.(page - 1)}
          disabled={!canPrev}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#344054] hover:bg-gray-50 rounded-lg border border-gray-200 bg-white transition-all shadow-[0_1px_2px_rgba(16,24,40,0.04)] disabled:opacity-40 disabled:cursor-not-allowed"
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
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#344054] hover:bg-gray-50 rounded-lg border border-gray-200 bg-white transition-all shadow-[0_1px_2px_rgba(16,24,40,0.04)] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Next
          <ArrowRight size={16} color="#344054" />
        </button>
      </div>
    </div>
  );
};
