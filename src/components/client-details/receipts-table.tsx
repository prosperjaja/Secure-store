"use client";

import { Receipt } from "@/src/types/receipt";
import { Checkbox, Menu } from "@mantine/core";
import { More } from "iconsax-reactjs";

import { ManagerListMeta } from "@/src/api/types/managers";

interface ReceiptsTableProps {
  receipts: Receipt[];
  /** Raw receipt UUIDs, aligned by index with `receipts` (for detail view). */
  rowIds?: string[];
  loading?: boolean;
  meta?: ManagerListMeta;
  page?: number;
  onPageChange?: (page: number) => void;
  onView?: (receiptId: string) => void;
}

const getStatusColor = (status: string) => {
  switch (status) {
    case "active":
      return "text-green-700 bg-green-50";
    case "cancelled":
      return "text-red-700 bg-red-50";
    case "liened":
    case "pledge":
    case "pledged":
      return "text-blue-700 bg-blue-50";
    case "trade":
    case "traded":
      return "text-purple-700 bg-purple-50";
    default:
      return "text-gray-700 bg-gray-50";
  }
};

const getStatusDotColor = (status: string) => {
  switch (status) {
    case "active":
      return "bg-green-700";
    case "cancelled":
      return "bg-red-700";
    case "liened":
    case "pledge":
    case "pledged":
      return "bg-blue-700";
    case "trade":
    case "traded":
      return "bg-purple-700";
    default:
      return "bg-gray-700";
  }
};

export const ReceiptsTable = ({
  receipts,
  rowIds,
  loading,
  meta,
  page = 1,
  onPageChange,
  onView,
}: ReceiptsTableProps) => {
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
    <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
      <div className="w-full min-w-0 overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
            <tr>
              <th className="px-6 py-3 text-left">
                <Checkbox size="xs" />
              </th>
              {[
                "Receipt ID",
                "Commodity",
                "Quantity",
                "Net weight(mt)",
                "Grade",
                "Date issued",
                "Status",
                "Action",
              ].map((h) => (
                <th
                  key={h}
                  className="px-6 py-3 text-left text-xs font-medium text-[#667085] uppercase tracking-wider"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-[#E5E7EB]">
            {loading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx}>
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
                  className="px-6 py-12 text-center text-sm text-[#667085]"
                >
                  No receipts for this client yet.
                </td>
              </tr>
            ) : (
              receipts.map((receipt, idx) => (
                <tr key={idx} className="hover:bg-[#F9FAFB]">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Checkbox size="xs" />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-[#101828]">
                    {receipt.id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#667085]">
                    {receipt.commodity}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#667085]">
                    {receipt.quantity}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#667085]">
                    {receipt.netWeight}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#667085]">
                    {receipt.grade}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#667085]">
                    {receipt.dateIssued}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                        receipt.status
                      )}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${getStatusDotColor(
                          receipt.status
                        )}`}
                      ></span>
                      {receipt.status.charAt(0).toUpperCase() +
                        receipt.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#667085]">
                    <Menu shadow="md" width={150}>
                      <Menu.Target>
                        <button className="p-1 hover:bg-gray-100 rounded cursor-pointer">
                          <More
                            size={16}
                            color="#667085"
                            className="rotate-90"
                          />
                        </button>
                      </Menu.Target>
                      <Menu.Dropdown>
                        <Menu.Item
                          onClick={() => {
                            const rid = rowIds?.[idx];
                            if (rid) onView?.(rid);
                          }}
                        >
                          View
                        </Menu.Item>
                        <Menu.Item>Withdraw</Menu.Item>
                        <Menu.Item>Pledge</Menu.Item>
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
      <div className="flex items-center justify-between px-6 py-4 border-t border-[#E5E7EB]">
        <button
          onClick={() => canPrev && onPageChange?.(page - 1)}
          disabled={!canPrev}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#344054] hover:bg-gray-50 rounded-lg border border-[#D0D5DD] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path
              d="M12.5 5L7.5 10L12.5 15"
              stroke="currentColor"
              strokeWidth="1.67"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Previous
        </button>

        <div className="flex items-center gap-2">
          {pageNumbers.map((p, index) =>
            p === "..." ? (
              <span key={`e${index}`} className="px-2 text-[#667085]">
                …
              </span>
            ) : (
              <button
                key={p}
                onClick={() => onPageChange?.(p)}
                className={`w-10 h-10 rounded-lg text-sm font-medium ${
                  p === page
                    ? "bg-[#F9FAFB] text-[#344054] border border-[#D0D5DD]"
                    : "text-[#667085] hover:bg-gray-50"
                }`}
              >
                {p}
              </button>
            )
          )}
        </div>

        <button
          onClick={() => canNext && onPageChange?.(page + 1)}
          disabled={!canNext}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#344054] hover:bg-gray-50 rounded-lg border border-[#D0D5DD] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Next
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path
              d="M7.5 15L12.5 10L7.5 5"
              stroke="currentColor"
              strokeWidth="1.67"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>
  );
};
