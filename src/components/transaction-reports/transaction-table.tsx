"use client";

import { Checkbox } from "@mantine/core";
import { ArrowLeft, ArrowRight } from "iconsax-reactjs";
import clsx from "clsx";
import { motion } from "framer-motion";

interface Transaction {
  id: string;
  transactionId: string;
  status: "success" | "failed" | "pending";
  clientName: string;
  date: string;
  type: "withdrawal" | "pledge" | "lien" | "deposit";
  commodity: string;
  quantity: string;
  receiptId: string;
}

interface TransactionTableProps {
  transactions: Transaction[];
}

const STATUS_STYLES: Record<
  string,
  { pill: string; dot: string; ring: string; label: string }
> = {
  success: {
    pill: "bg-[#ECFDF3]",
    dot: "bg-[#12B76A]",
    ring: "ring-[#067647]/15",
    label: "text-[#067647]",
  },
  failed: {
    pill: "bg-[#FEF3F2]",
    dot: "bg-[#F04438]",
    ring: "ring-[#B42318]/15",
    label: "text-[#B42318]",
  },
  pending: {
    pill: "bg-[#FFFAEB]",
    dot: "bg-[#F79009]",
    ring: "ring-[#B54708]/15",
    label: "text-[#B54708]",
  },
};

export const TransactionTable = ({ transactions }: TransactionTableProps) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.06)] overflow-hidden"
    >
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-[#FAFAFB] border-b border-gray-100 sticky top-0 z-10">
            <tr>
              <th className="px-6 py-3 text-left">
                <Checkbox size="xs" />
              </th>
              {[
                "Transaction ID",
                "Status",
                "Client name",
                "Date",
                "Type",
                "Commodity",
                "Quantity(mt)",
                "Receipt ID",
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
            {transactions.map((transaction, idx) => {
              const style =
                STATUS_STYLES[transaction.status] ?? STATUS_STYLES.pending;
              return (
                <tr
                  key={transaction.id ?? idx}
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
                        {transaction.transactionId}
                      </span>
                    </span>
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
                      {transaction.status.charAt(0).toUpperCase() +
                        transaction.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-[#475467]">
                    {transaction.clientName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#475467]">
                    {transaction.date}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#475467] capitalize font-medium">
                    {transaction.type}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#475467]">
                    {transaction.commodity}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#475467] tabular-nums">
                    {transaction.quantity}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-[#5925DC]">
                    {transaction.receiptId}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      type="button"
                      className="text-sm font-semibold text-[#475467] hover:text-[#5925DC] hover:bg-[#F4F3FF] rounded-lg py-1 px-2.5 inline-flex items-center justify-center cursor-pointer transition-colors"
                    >
                      View
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gradient-to-r from-[#FAFAFB] via-white to-[#FAFAFB]">
        <button className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#344054] hover:bg-gray-50 hover:border-gray-300 rounded-lg border border-gray-200 bg-white transition-all shadow-[0_1px_2px_rgba(16,24,40,0.04)] cursor-pointer">
          <ArrowLeft size={16} color="#344054" />
          Previous
        </button>

        <div className="flex items-center gap-1.5">
          {[1, 2, 3, "...", 8, 9, 10].map((page, index) => (
            <button
              key={index}
              className={clsx(
                "w-9 h-9 rounded-lg text-sm font-semibold transition-colors cursor-pointer tabular-nums",
                page === 1
                  ? "bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] text-white shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
                  : "text-[#475467] hover:bg-[#F4F3FF] hover:text-[#5925DC]"
              )}
            >
              {page}
            </button>
          ))}
        </div>

        <button className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#344054] hover:bg-gray-50 hover:border-gray-300 rounded-lg border border-gray-200 bg-white transition-all shadow-[0_1px_2px_rgba(16,24,40,0.04)] cursor-pointer">
          Next
          <ArrowRight size={16} color="#344054" />
        </button>
      </div>
    </motion.div>
  );
};
