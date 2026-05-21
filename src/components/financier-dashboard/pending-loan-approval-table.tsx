"use client";

import { useState } from "react";
import { Checkbox } from "@mantine/core";

import { useAuth } from "../../contexts/auth-context";
import { UserRole } from "../../types/auth";
import { useApproveLoan } from "../../hooks/loans/use-approve-loan";
import { useRejectLoan } from "../../hooks/loans/use-reject-loan";

type LoanApproval = {
  id: string;
  receipt: string;
  client: string;
  amount: string;
  status: "released" | "pledge" | "pending";
};

// The admin loans list endpoint isn't surfaced yet — keep the placeholder rows
// so the table renders, but the Approve/Reject actions are wired to the real
// mutations (POST /loans/:id/approve|reject) for tenant/global admins.
const mockLoanApprovals: LoanApproval[] = [
  {
    id: "1",
    receipt: "WR-2025-01",
    client: "Sunrise Farms Inc.",
    amount: "60,000",
    status: "pending",
  },
  {
    id: "2",
    receipt: "WR-2025-01",
    client: "Green Valley Traders",
    amount: "60,000",
    status: "pending",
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
  const { user } = useAuth();
  const approve = useApproveLoan();
  const reject = useRejectLoan();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const canAdminAction =
    user?.role === UserRole.TENANT_ADMIN ||
    user?.role === UserRole.GLOBAL_ADMIN ||
    user?.roles?.some(
      (r) => r === UserRole.TENANT_ADMIN || r === UserRole.GLOBAL_ADMIN
    ) === true;

  const handleApprove = (id: string) => {
    setPendingId(id);
    approve.mutate(id, { onSettled: () => setPendingId(null) });
  };

  const handleReject = (id: string) => {
    setPendingId(id);
    reject.mutate({ id }, { onSettled: () => setPendingId(null) });
  };

  return (
    <div className="w-full min-w-0 bg-white rounded-xl border border-[#E5E7EB] overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-[#E5E7EB]">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-semibold text-[#101828]">
            Pending Loan Approval
          </h3>
          <span className="bg-[#EEF2FF] text-[#4F46E5] text-xs font-medium px-2 py-0.5 rounded-full">
            {mockLoanApprovals.length}
          </span>
        </div>
        <button className="py-1 px-3 flex items-center justify-center bg-white rounded-lg border border-[#e8e8e8] cursor-pointer active:scale-95 transition-transform duration-150">
          <p className="text-sm font-medium text-[#000]">See All</p>
        </button>
      </div>

      {/* Table */}
      <div className="w-full min-w-0 overflow-x-auto">
        <table className="w-full min-w-[900px]">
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
                Status
              </th>
              <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
                Quick Action
              </th>
            </tr>
          </thead>
          <tbody>
            {mockLoanApprovals.map((loan) => {
              const style = statusStyles[loan.status];
              const busy = pendingId === loan.id;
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
                    {canAdminAction ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleApprove(loan.id)}
                          className="text-sm font-medium text-white py-1 px-2.5 rounded-md bg-[#16A34A] hover:bg-[#15803d] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReject(loan.id)}
                          className="text-sm font-medium text-[#B42318] py-1 px-2.5 rounded-md bg-white border border-[#FECDCA] hover:bg-[#FEF3F2] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <p className="text-sm font-medium text-[#4F46E5] py-1 px-2 w-fit hover:bg-blue-50 rounded-2xl cursor-pointer">
                        View
                      </p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
