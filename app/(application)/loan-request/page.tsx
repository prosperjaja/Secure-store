"use client";

import { useState, useMemo } from "react";
import { TextInput } from "@mantine/core";
import { SearchNormal1, Setting4 } from "iconsax-reactjs";
import {
  LoanRequestTopTabs,
  LoanTopTab,
} from "@/src/components/loan-request/loan-request-top-tabs";
import {
  LoanRequestStatusTabs,
  LoanStatusTab,
} from "@/src/components/loan-request/loan-request-status-tabs";
import {
  LoanRequestTable,
  LoanRequestItem,
} from "@/src/components/loan-request/loan-request-table";
import {
  ReleaseRequestTable,
  ReleaseRequestItem,
} from "@/src/components/loan-request/release-request-table";

const mockLoanRequests: LoanRequestItem[] = [
  {
    id: "1",
    loanId: "WR-2025-01",
    clientTenant: "AgriCorp Pvt Ltd",
    receiptId: "WHR-2024-016",
    warehouse: "Southern Storage Hub",
    requested: "15M",
    collateral: "19M",
    dateRequested: "2024-11-15",
    status: "active",
    maturity: "2024-11-15",
  },
  {
    id: "2",
    loanId: "WR-2025-01",
    clientTenant: "Green Fields Cooperative",
    receiptId: "WHR-2024-016",
    warehouse: "Southern Storage Hub",
    requested: "10M",
    collateral: "14M",
    dateRequested: "2024-11-15",
    status: "pending",
    maturity: "2024-11-15",
  },
  {
    id: "3",
    loanId: "WR-2025-01",
    clientTenant: "Cotton Kings Ltd",
    receiptId: "WHR-2024-016",
    warehouse: "Southern Storage Hub",
    requested: "15M",
    collateral: "19M",
    dateRequested: "2024-11-15",
    status: "active",
    maturity: "2024-11-15",
  },
  {
    id: "4",
    loanId: "WR-2025-01",
    clientTenant: "Harvest Moon Farms",
    receiptId: "WHR-2024-016",
    warehouse: "Southern Storage Hub",
    requested: "10M",
    collateral: "14M",
    dateRequested: "2024-11-15",
    status: "pending",
    maturity: "2024-11-15",
  },
  {
    id: "5",
    loanId: "WR-2025-01",
    clientTenant: "Cotton Kings Ltd",
    receiptId: "WHR-2024-016",
    warehouse: "Southern Storage Hub",
    requested: "15M",
    collateral: "19M",
    dateRequested: "2024-11-15",
    status: "active",
    maturity: "2024-11-15",
  },
  {
    id: "6",
    loanId: "LN-2025-01",
    clientTenant: "AgriCorp Pvt Ltd",
    receiptId: "WHR-2024-016",
    warehouse: "Southern Storage Hub",
    requested: "15M",
    collateral: "19M",
    dateRequested: "2024-11-15",
    status: "in_review",
    maturity: null,
  },
  {
    id: "7",
    loanId: "LN-2025-01",
    clientTenant: "Green Fields Cooperative",
    receiptId: "WHR-2024-016",
    warehouse: "Southern Storage Hub",
    requested: "10M",
    collateral: "14M",
    dateRequested: "2024-11-15",
    status: "in_review",
    maturity: null,
  },
  {
    id: "8",
    loanId: "LN-2025-01",
    clientTenant: "AgriCorp Pvt Ltd",
    receiptId: "WHR-2024-016",
    warehouse: "Southern Storage Hub",
    requested: "15M",
    collateral: "19M",
    dateRequested: "2024-11-15",
    status: "overdue",
    maturity: "2024-11-15",
  },
  {
    id: "9",
    loanId: "LN-2025-01",
    clientTenant: "Green Fields Cooperative",
    receiptId: "WHR-2024-016",
    warehouse: "Southern Storage Hub",
    requested: "10M",
    collateral: "14M",
    dateRequested: "2024-11-15",
    status: "overdue",
    maturity: "2024-11-15",
  },
];

const mockReleaseRequests: ReleaseRequestItem[] = [
  {
    id: "1",
    loanId: "WR-2025-01",
    clientTenant: "AgriCorp Pvt Ltd",
    receiptId: "WHR-2024-016",
    warehouse: "Southern Storage Hub",
    amount: "19M",
    releaseRequest: "2024-11-15",
    status: "approved",
  },
  {
    id: "2",
    loanId: "WR-2025-01",
    clientTenant: "Green Fields Cooperative",
    receiptId: "WHR-2024-016",
    warehouse: "Southern Storage Hub",
    amount: "14M",
    releaseRequest: "2024-11-15",
    status: "awaiting_review",
  },
  {
    id: "3",
    loanId: "WR-2025-01",
    clientTenant: "Cotton Kings Ltd",
    receiptId: "WHR-2024-016",
    warehouse: "Southern Storage Hub",
    amount: "19M",
    releaseRequest: "2024-11-15",
    status: "approved",
  },
  {
    id: "4",
    loanId: "WR-2025-01",
    clientTenant: "Harvest Moon Farms",
    receiptId: "WHR-2024-016",
    warehouse: "Southern Storage Hub",
    amount: "14M",
    releaseRequest: "2024-11-15",
    status: "awaiting_review",
  },
  {
    id: "5",
    loanId: "WR-2025-01",
    clientTenant: "Cotton Kings Ltd",
    receiptId: "WHR-2024-016",
    warehouse: "Southern Storage Hub",
    amount: "19M",
    releaseRequest: "2024-11-15",
    status: "approved",
  },
];

export default function LoanRequestPage() {
  const [topTab, setTopTab] = useState<LoanTopTab>("loan-request");
  const [statusTab, setStatusTab] = useState<LoanStatusTab>("all");

  const filteredLoans = useMemo(() => {
    if (statusTab === "all") return mockLoanRequests;
    return mockLoanRequests.filter((l) => l.status === statusTab);
  }, [statusTab]);

  const counts = useMemo(() => {
    const active = mockLoanRequests.filter((l) => l.status === "active").length;
    const pending = mockLoanRequests.filter(
      (l) => l.status === "pending",
    ).length;
    const in_review = mockLoanRequests.filter(
      (l) => l.status === "in_review",
    ).length;
    const overdue = mockLoanRequests.filter(
      (l) => l.status === "overdue",
    ).length;
    return {
      all: mockLoanRequests.length,
      active,
      pending,
      in_review,
      overdue,
    };
  }, []);

  const title = topTab === "loan-request" ? "Loan Request" : "Release Requests";

  return (
    <div className="flex flex-col h-full p-6 gap-6 overflow-auto bg-[#F9FAFB]">
      {/* Top Tabs */}
      <LoanRequestTopTabs activeTab={topTab} onTabChange={setTopTab} />

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#101828]">{title}</h1>
        <p className="text-sm text-[#667085] mt-1">
          Review and process loan requests
        </p>
      </div>

      {/* Search and Filter */}
      <div className="flex items-center justify-between gap-4">
        <TextInput
          placeholder="Search loans...."
          rightSection={<SearchNormal1 size={16} color="#667085" />}
          classNames={{
            root: "w-80",
            input: "!h-8 !rounded-lg border-[#D0D5DD]",
          }}
        />

        <button className="flex items-center gap-2 px-4 py-1 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 bg-white cursor-pointer">
          <Setting4 size={16} color="#344054" />
          Filter
        </button>
      </div>

      {topTab === "loan-request" ? (
        <>
          {/* Status Tabs */}
          <LoanRequestStatusTabs
            activeTab={statusTab}
            onTabChange={setStatusTab}
            counts={counts}
          />

          {/* Loan Request Table */}
          <LoanRequestTable loans={filteredLoans} activeTab={statusTab} />
        </>
      ) : (
        /* Release Request Table */
        <ReleaseRequestTable requests={mockReleaseRequests} />
      )}
    </div>
  );
}
