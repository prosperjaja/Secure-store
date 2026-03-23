"use client";

import { Checkbox } from "@mantine/core";

type LoanApproval = {
  id: string;
  receipt: string;
  client: string;
  amount: string;
  status: "released" | "pledge" | "pending";
};

const mockLoanApprovals: LoanApproval[] = [
  {
    id: "1",
    receipt: "WR-2025-01",
    client: "Sunrise Farms Inc.",
    amount: "60,000",
    status: "released",
  },
  {
    id: "2",
    receipt: "WR-2025-01",
    client: "Green Valley Traders",
    amount: "60,000",
    status: "pledge",
  },
];

const statusStyles = {
  released: {
    color: "#16A34A",
    dotColor: "#16A34A",
    bg: "#f0fdf4",
    label: "Released",
  },
  pledge: {
    color: "#4F46E5",
    dotColor: "#4F46E5",
    bg: "#eef2ff",
    label: "Pledge",
  },
  pending: {
    color: "#F59E0B",
    dotColor: "#F59E0B",
    bg: "#fefce8",
    label: "Pending",
  },
};

export const PendingLoanApprovalTable = () => {
  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-[#E5E7EB]">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-semibold text-[#101828]">
            Pending Loan Approval
          </h3>
          <span className="bg-[#EEF2FF] text-[#4F46E5] text-xs font-medium px-2 py-0.5 rounded-full">
            100
          </span>
        </div>
        <button className="py-1 px-3 flex items-center justify-center bg-white rounded-lg border border-[#e8e8e8] cursor-pointer active:scale-95 transition-transform duration-150">
          <p className="text-sm font-medium text-[#000]">See All</p>
        </button>
      </div>

      {/* Table */}
      <table className="w-full">
        <thead>
          <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
            <th className="py-3 px-4 text-left">
              <Checkbox size="xs" />
            </th>
            <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
              Receipt
            </th>
            <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
              Client
            </th>
            <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
              Amount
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
            <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
              Quick Action
            </th>
          </tr>
        </thead>
        <tbody>
          {mockLoanApprovals.map((loan) => {
            const style = statusStyles[loan.status];
            return (
              <tr
                key={loan.id}
                className="border-b border-[#E5E7EB] hover:bg-[#F9FAFB]"
              >
                <td className="py-3 px-4">
                  <Checkbox size="xs" />
                </td>
                <td className="py-3 px-4 text-sm font-medium text-[#101828]">
                  {loan.receipt}
                </td>
                <td className="py-3 px-4 text-sm text-[#667085]">
                  {loan.client}
                </td>
                <td className="py-3 px-4 text-sm text-[#101828]">
                  {loan.amount}
                </td>
                <td className="py-3 px-4">
                  <div
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full w-fit"
                    style={{ backgroundColor: style.bg }}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: style.dotColor }}
                    />
                    <span
                      className="text-sm"
                      style={{ color: style.color }}
                    >
                      {style.label}
                    </span>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <p className="text-sm font-medium text-[#4F46E5] py-1 px-2 w-fit hover:bg-blue-50 rounded-2xl cursor-pointer">
                    View
                  </p>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
