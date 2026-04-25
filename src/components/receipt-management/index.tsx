"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "iconsax-reactjs";

import { StatsCards } from "./stats-cards";
import { SearchTabs, ReceiptTab } from "./search-tabs";
import { ReceiptMgmntTable } from "./receipt-mgmnt-table";
import { ReceiptDetailModal } from "./receipt-detail-modal";

const PAGE_SIZE = 10;

export const ReceiptManagement = () => {
  const router = useRouter();

  const [tab, setTab] = useState<ReceiptTab>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(null);

  const handleTabChange = (next: ReceiptTab) => {
    setTab(next);
    setPage(1);
  };

  const handleSearchChange = (next: string) => {
    setSearch(next);
    setPage(1);
  };

  return (
    <div className="flex h-full overflow-auto">
      <div className="flex-1 p-4 bg-white">
        <header className="flex items-center justify-between px-2">
          <div className="flex items-center gap-3">
            <button
              className="p-2 hover:bg-[#F3F4F6] rounded-lg transition-colors cursor-pointer"
              onClick={() => router.back()}
            >
              <ArrowLeft size={20} color="#101828" />
            </button>
            <div className="flex flex-col">
              <h1 className="text-xl font-semibold text-[#101828]">
                Receipt Management
              </h1>
              <p className="text-sm text-[#667085]">
                View and manage your receipts
              </p>
            </div>
          </div>
        </header>

        <div className="flex flex-col gap-6">
          <StatsCards />
          <SearchTabs value={tab} onChange={handleTabChange} />
          <ReceiptMgmntTable
            tab={tab}
            search={search}
            onSearchChange={handleSearchChange}
            page={page}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            onView={setSelectedReceiptId}
          />
        </div>
      </div>

      <ReceiptDetailModal
        receiptId={selectedReceiptId}
        onClose={() => setSelectedReceiptId(null)}
      />
    </div>
  );
};
