"use client";

import { useState, useRef, useEffect } from "react";
import { Checkbox } from "@mantine/core";
import { ArrowLeft, ArrowRight, More } from "iconsax-reactjs";
import { LoanStatusTab } from "./loan-request-status-tabs";

export type LoanRequestItem = {
  id: string;
  loanId: string;
  clientTenant: string;
  receiptId: string;
  warehouse: string;
  requested: string;
  collateral: string;
  dateRequested: string;
  status: "active" | "pending" | "in_review" | "overdue";
  maturity: string | null;
};

type LoanRequestTableProps = {
  loans: LoanRequestItem[];
  activeTab: LoanStatusTab;
};

const statusStyles = {
  active: {
    color: "#16A34A",
    dotColor: "#16A34A",
    bg: "#f0fdf4",
    label: "Active",
  },
  pending: {
    color: "#F59E0B",
    dotColor: "#F59E0B",
    bg: "#fefce8",
    label: "Pending",
  },
  in_review: {
    color: "#4F46E5",
    dotColor: "#4F46E5",
    bg: "#eef2ff",
    label: "In Review",
  },
  overdue: {
    color: "#DC2626",
    dotColor: "#DC2626",
    bg: "#fef2f2",
    label: "Overdue",
  },
};

const ActionMenu = ({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={menuRef}
      className="absolute right-0 top-8 z-10 bg-white rounded-xl shadow-md py-1 min-w-[140px]"
    >
      <button className="w-full px-4 py-1 text-sm text-[#344054] text-left hover:bg-[#F9FAFB] cursor-pointer">
        View details
      </button>
      <button className="w-full px-4 py-1 text-sm text-[#16A34A] text-left hover:bg-[#F9FAFB] cursor-pointer">
        Approve
      </button>
      <button className="w-full px-4 py-1 text-sm text-[#DC2626] text-left hover:bg-[#F9FAFB] cursor-pointer">
        Reject
      </button>
    </div>
  );
};

export const LoanRequestTable = ({
  loans,
  activeTab,
}: LoanRequestTableProps) => {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const showMaturity = activeTab !== "all";

  return (
    <div className="w-full min-w-0 bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
      <div className="w-full min-w-0 overflow-x-auto">
        <table className="w-full min-w-[900px]">
        <thead>
          <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
            <th className="py-3 px-4 text-left">
              <Checkbox size="xs" />
            </th>
            <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
              Loan ID
            </th>
            <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
              Client/Tenant
            </th>
            <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
              Receipt/Warehouse
            </th>
            <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
              Requested
            </th>
            <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
              Collateral
            </th>
            <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
              Date Requested
            </th>
            <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
              <div className="flex items-center gap-1">
                Status
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M6 2.5V9.5M6 9.5L3 6.5M6 9.5L9 6.5"
                    stroke="#667085"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </th>
            {showMaturity && (
              <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
                Maturity
              </th>
            )}
            <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
              {activeTab === "in_review" || activeTab === "overdue"
                ? "Action"
                : ""}
            </th>
          </tr>
        </thead>
        <tbody>
          {loans.map((loan) => {
            const style = statusStyles[loan.status];
            return (
              <tr
                key={loan.id}
                className="border-b border-[#E5E7EB] hover:bg-[#F9FAFB]"
              >
                <td className="py-3 px-4">
                  <Checkbox size="xs" />
                </td>
                <td className="py-3 px-4 text-sm text-[#101828]">
                  {loan.loanId}
                </td>
                <td className="py-3 px-4 text-sm text-[#101828]">
                  {loan.clientTenant}
                </td>
                <td className="py-3 px-4">
                  <div className="text-sm text-[#101828]">{loan.receiptId}</div>
                  <div className="text-xs text-[#667085]">{loan.warehouse}</div>
                </td>
                <td className="py-3 px-4 text-sm text-[#101828]">
                  {loan.requested}
                </td>
                <td className="py-3 px-4 text-sm text-[#101828]">
                  {loan.collateral}
                </td>
                <td className="py-3 px-4 text-sm text-[#101828]">
                  {loan.dateRequested}
                </td>
                <td className="py-3 px-4">
                  <div
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full w-fit"
                    style={{ backgroundColor: style.bg }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: style.dotColor }}
                    />
                    <span className="text-sm" style={{ color: style.color }}>
                      {style.label}
                    </span>
                  </div>
                </td>
                {showMaturity && (
                  <td className="py-3 px-4 text-sm">
                    {loan.maturity ? (
                      <span className="text-[#DC2626]">{loan.maturity}</span>
                    ) : (
                      <span className="text-[#667085]">-</span>
                    )}
                  </td>
                )}
                <td className="py-3 px-4 relative">
                  <button
                    className="p-1 hover:bg-gray-100 rounded cursor-pointer"
                    onClick={() =>
                      setOpenMenuId(openMenuId === loan.id ? null : loan.id)
                    }
                  >
                    <More size={14} color="#667085" className="rotate-90" />
                  </button>
                  <ActionMenu
                    isOpen={openMenuId === loan.id}
                    onClose={() => setOpenMenuId(null)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-4 py-3 border-t border-[#E5E7EB]">
        <button className="flex items-center gap-2 px-3 py-1 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer">
          <ArrowLeft size={16} color="#344054" />
          Previous
        </button>
        <div className="flex items-center gap-1">
          <button className="w-8 h-8 flex items-center justify-center text-sm font-medium text-white bg-[#4F46E5] rounded-lg">
            1
          </button>
          <button className="w-8 h-8 flex items-center justify-center text-sm font-medium text-[#344054] hover:bg-gray-50 rounded-lg cursor-pointer">
            2
          </button>
          <button className="w-8 h-8 flex items-center justify-center text-sm font-medium text-[#344054] hover:bg-gray-50 rounded-lg cursor-pointer">
            3
          </button>
          <span className="text-sm text-[#667085]">...</span>
          <button className="w-8 h-8 flex items-center justify-center text-sm font-medium text-[#344054] hover:bg-gray-50 rounded-lg cursor-pointer">
            8
          </button>
          <button className="w-8 h-8 flex items-center justify-center text-sm font-medium text-[#344054] hover:bg-gray-50 rounded-lg cursor-pointer">
            9
          </button>
          <button className="w-8 h-8 flex items-center justify-center text-sm font-medium text-[#344054] hover:bg-gray-50 rounded-lg cursor-pointer">
            10
          </button>
        </div>
        <button className="flex items-center gap-2 px-3 py-1 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer">
          Next
          <ArrowRight size={16} color="#344054" />
        </button>
      </div>
    </div>
  );
};
