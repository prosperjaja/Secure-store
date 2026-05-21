"use client";

import { ManagerListMeta } from "@/src/api/types/managers";
import { WmClientTransaction } from "@/src/api/types/wm";

interface TransactionsTableProps {
  transactions: WmClientTransaction[];
  loading?: boolean;
  meta?: ManagerListMeta;
  page?: number;
  onPageChange?: (page: number) => void;
}

const TYPE_STYLES: Record<string, string> = {
  DEPOSIT: "text-green-700 bg-green-50",
  WITHDRAWAL: "text-amber-700 bg-amber-50",
  LOAN: "text-blue-700 bg-blue-50",
  TRADE: "text-purple-700 bg-purple-50",
};

const STATUS_STYLES: Record<string, string> = {
  active: "text-green-700 bg-green-50",
  completed: "text-green-700 bg-green-50",
  approved: "text-green-700 bg-green-50",
  pending: "text-amber-700 bg-amber-50",
  rejected: "text-red-700 bg-red-50",
  cancelled: "text-red-700 bg-red-50",
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

const fmtDate = (v?: string | null) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString();
};

export const TransactionsTable = ({
  transactions,
  loading,
  meta,
  page = 1,
  onPageChange,
}: TransactionsTableProps) => {
  const totalPages = meta?.totalPages ?? 1;
  const canPrev = page > 1;
  const canNext = totalPages ? page < totalPages : false;

  const pageNumbers: (number | "...")[] =
    !totalPages || totalPages <= 7
      ? Array.from({ length: Math.max(totalPages, 1) }, (_, i) => i + 1)
      : ([1, 2, 3, "...", totalPages - 1, totalPages] as (number | "...")[]);

  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
      <div className="w-full min-w-0 overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
            <tr>
              {[
                "Type",
                "Reference",
                "Commodity",
                "Quantity",
                "Status",
                "Date",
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
                  {Array.from({ length: 6 }).map((__, c) => (
                    <td key={c} className="px-6 py-4">
                      <div className="h-4 w-20 rounded bg-gray-100 animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : transactions.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-6 py-12 text-center text-sm text-[#667085]"
                >
                  No transactions for this client yet.
                </td>
              </tr>
            ) : (
              transactions.map((t, idx) => {
                const type = (t.type ?? "").toString().toUpperCase();
                const status = (t.status ?? "").toString().toLowerCase();
                const qty =
                  t.quantity == null
                    ? "—"
                    : `${
                        typeof t.quantity === "number"
                          ? t.quantity.toLocaleString()
                          : t.quantity
                      }${t.unit ? ` ${t.unit}` : ""}`;
                return (
                  <tr key={t.id ?? idx} className="hover:bg-[#F9FAFB]">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                          TYPE_STYLES[type] ?? "text-gray-700 bg-gray-50"
                        }`}
                      >
                        {type ? cap(type) : "—"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-[#101828]">
                      {t.reference ?? t.receiptNumber ?? t.receiptId ?? "—"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-[#667085]">
                      {t.commodity ?? "—"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-[#667085]">
                      {qty}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                          STATUS_STYLES[status] ?? "text-gray-700 bg-gray-50"
                        }`}
                      >
                        {status ? cap(status) : "—"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-[#667085]">
                      {fmtDate(t.createdAt ?? t.date)}
                    </td>
                  </tr>
                );
              })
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
        </button>
      </div>
    </div>
  );
};
