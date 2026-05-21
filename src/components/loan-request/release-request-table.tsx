"use client";

import { Checkbox } from "@mantine/core";
import { ArrowLeft, ArrowRight } from "iconsax-reactjs";

export type ReleaseRequestItem = {
  id: string;
  loanId: string;
  clientTenant: string;
  receiptId: string;
  warehouse: string;
  amount: string;
  releaseRequest: string;
  status: "approved" | "awaiting_review";
};

type ReleaseRequestTableProps = {
  requests: ReleaseRequestItem[];
};

const statusStyles = {
  approved: {
    color: "#16A34A",
    dotColor: "#16A34A",
    bg: "#f0fdf4",
    label: "Approved",
  },
  awaiting_review: {
    color: "#F59E0B",
    dotColor: "#F59E0B",
    bg: "#fefce8",
    label: "Awaiting Review",
  },
};

export const ReleaseRequestTable = ({ requests }: ReleaseRequestTableProps) => {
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
              Receipt
            </th>
            <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
              Warehouse
            </th>
            <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
              Amount
            </th>
            <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
              Release Request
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
              Action
            </th>
          </tr>
        </thead>
        <tbody>
          {requests.map((request) => {
            const style = statusStyles[request.status];
            return (
              <tr
                key={request.id}
                className="border-b border-[#E5E7EB] hover:bg-[#F9FAFB]"
              >
                <td className="py-3 px-4">
                  <Checkbox size="xs" />
                </td>
                <td className="py-3 px-4 text-sm text-[#101828]">
                  {request.loanId}
                </td>
                <td className="py-3 px-4 text-sm text-[#101828]">
                  {request.clientTenant}
                </td>
                <td className="py-3 px-4 text-sm text-[#101828]">
                  {request.receiptId}
                </td>
                <td className="py-3 px-4 text-sm text-[#101828]">
                  {request.warehouse}
                </td>
                <td className="py-3 px-4 text-sm text-[#101828]">
                  {request.amount}
                </td>
                <td className="py-3 px-4 text-sm text-[#101828]">
                  {request.releaseRequest}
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
                    <span className="text-sm" style={{ color: style.color }}>
                      {style.label}
                    </span>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <button className="text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg px-3 py-1 hover:bg-gray-50 cursor-pointer">
                    Review
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-4 py-3 border-t border-[#E5E7EB]">
        <button className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer">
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
        <button className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer">
          Next
          <ArrowRight size={16} color="#344054" />
        </button>
      </div>
    </div>
  );
};
