"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Filter, SearchNormal, Chart } from "iconsax-reactjs";
import { FaDownload } from "react-icons/fa6";
import { motion } from "framer-motion";

import { Button } from "../ui/mantine/button";
import { TextInput } from "../ui/mantine/TextInput";
import { TxnReportTable } from "./txn-report-table";
import { TransactionSummaryCards } from "./transaction-summary-cards";
import { TransactionTabs, TransactionType } from "./transaction-tabs";
import { TransactionDetailModal } from "./transaction-detail-modal";
import { transactionRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";

const PAGE_SIZE = 10;

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

export const TxnReportsSetup = () => {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<TransactionType>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  // The new /me/transactions/:type/:id detail endpoint needs both pieces, so
  // we track them as a tuple rather than a bare id.
  const [selected, setSelected] = useState<{
    type: string;
    id: string;
  } | null>(null);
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
    <div className="relative flex-1 flex flex-col overflow-auto">
      {/* Decorative backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.3]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(15,23,42,0.06) 1px, transparent 0)",
            backgroundSize: "22px 22px",
          }}
        />
        <div className="absolute -top-40 -right-32 w-[480px] h-[480px] rounded-full bg-gradient-to-br from-[#7a4cff]/15 via-[#7a4cff]/8 to-transparent blur-3xl" />
        <div className="absolute -bottom-40 -left-32 w-[480px] h-[480px] rounded-full bg-gradient-to-tr from-[#3850d9]/15 via-[#3850d9]/8 to-transparent blur-3xl" />
      </div>

      <div className="relative z-10 flex flex-col gap-6 p-6">
        {/* Hero header */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
          className="relative overflow-hidden rounded-2xl p-5 text-white shadow-[0_14px_38px_-18px_rgba(40,30,160,0.45)]"
          style={{
            backgroundImage:
              "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
          }}
        >
          <div className="pointer-events-none absolute -top-20 -right-12 w-64 h-64 rounded-full bg-[#7a4cff]/30 blur-3xl" />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />

          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => router.back()}
                aria-label="Go back"
                className="p-2 rounded-xl bg-white/10 border border-white/15 backdrop-blur hover:bg-white/20 transition-colors cursor-pointer"
              >
                <ArrowLeft size={18} color="#fff" />
              </button>
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
                <Chart size={20} color="#fff" variant="Bold" />
              </span>
              <div className="flex flex-col gap-1">
                <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95">
                  Reporting
                </span>
                <h1 className="text-xl md:text-2xl font-bold tracking-tight">
                  Transaction Reports
                </h1>
                <p className="text-xs text-white/75">
                  View and export detailed transaction reports.
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              leftSection={<FaDownload color="#3850d9" size={14} />}
              loading={exporting}
              onClick={handleExport}
              classNames={{
                root: "!bg-white hover:!bg-white/95 !rounded-lg !shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)]",
                label: "!text-[#3850d9] !font-semibold",
              }}
            >
              Export Data
            </Button>
          </div>
        </motion.section>

        <motion.div
          initial="hidden"
          animate="show"
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
          }}
          className="flex flex-col gap-6"
        >
          <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
            <TransactionSummaryCards />
          </motion.div>

          <motion.div
            variants={fadeUp}
            transition={{ duration: 0.45, ease }}
            className="flex items-center justify-between gap-4 flex-wrap"
          >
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
                classNames={{
                  root: "!rounded-lg !border-[#D0D5DD] !h-10 hover:!bg-gray-50 transition-colors",
                }}
                leftSection={<Filter size={18} color="#344054" />}
              >
                Filter
              </Button>
            </div>
          </motion.div>

          <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
            <TxnReportTable
              filterType={activeTab}
              search={search}
              page={page}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
              onView={(type, id) => setSelected({ type: String(type), id })}
            />
          </motion.div>
        </motion.div>
      </div>

      <TransactionDetailModal
        type={selected?.type ?? null}
        transactionId={selected?.id ?? null}
        onClose={() => setSelected(null)}
      />
    </div>
  );
};
