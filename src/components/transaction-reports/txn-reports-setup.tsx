"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Filter, SearchNormal } from "iconsax-reactjs";
import { FaDownload } from "react-icons/fa6";

import { Button } from "../ui/mantine/button";
import { TextInput } from "../ui/mantine/TextInput";
import { TxnReportTable } from "./txn-report-table";
import { TransactionSummaryCards } from "./transaction-summary-cards";
import { TransactionTabs, TransactionType } from "./transaction-tabs";
import { TransactionDetailModal } from "./transaction-detail-modal";
import { transactionRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";

const PAGE_SIZE = 10;

export const TxnReportsSetup = () => {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<TransactionType>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const handleTabChange = (next: TransactionType) => {
    setActiveTab(next);
    setPage(1);
  };

  const handleSearchChange = (next: string) => {
    setSearch(next);
    setPage(1);
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      const res = await transactionRoutes.export({ format: "csv" });
      const blob = new Blob([res.data], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `transactions-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      notifySuccess("Transactions exported.", "Export ready");
    } catch (err) {
      notifyError(err, "Couldn't export transactions");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-6 overflow-auto bg-white">
      <header className="flex items-center justify-between p-3 border-b border-[#E5E7EB]">
        <div className="flex items-center gap-3">
          <button
            className="p-2 hover:bg-[#F3F4F6] rounded-lg transition-colors cursor-pointer"
            onClick={() => router.back()}
          >
            <ArrowLeft size={20} color="#101828" />
          </button>
          <div className="flex flex-col">
            <h1 className="text-xl font-semibold text-[#101828]">
              Transaction Reports
            </h1>
            <p className="text-sm text-[#667085]">
              View and export detailed transaction reports
            </p>
          </div>
        </div>
        <Button
          variant="primary"
          leftSection={<FaDownload color="#fff" size={16} />}
          loading={exporting}
          onClick={handleExport}
          classNames={{
            root: "!bg-[#4F46E5] hover:!bg-[#4338CA] !rounded-lg",
          }}
        >
          Export Data
        </Button>
      </header>

      <div className="flex-1 flex flex-col gap-6 p-4 overflow-auto">
        <TransactionSummaryCards />

        <div className="flex items-center justify-between gap-4 flex-wrap">
          <TransactionTabs activeTab={activeTab} onTabChange={handleTabChange} />
          <div className="flex items-center gap-3">
            <TextInput
              variant="default"
              placeholder="Search reports"
              rightSection={<SearchNormal size={18} color="#667085" />}
              value={search}
              onChange={(e) => handleSearchChange(e.currentTarget.value)}
              classNames={{ input: "!h-10 !w-[280px] !text-sm" }}
            />
            <Button
              variant="default"
              classNames={{ root: "!rounded-lg !border-[#D0D5DD] !h-10" }}
              leftSection={<Filter size={18} color="#344054" />}
            >
              Filter
            </Button>
          </div>
        </div>

        <TxnReportTable
          filterType={activeTab}
          search={search}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          onView={setSelectedId}
        />
      </div>

      <TransactionDetailModal
        transactionId={selectedId}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
};
