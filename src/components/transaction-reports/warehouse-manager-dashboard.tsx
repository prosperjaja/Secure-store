"use client";

import { useMemo, useState } from "react";
import { TransactionOverviewCards } from "./overview-cards";
import { TransactionTable } from "./transaction-table";
import { WmTransactionDetailModal } from "./wm-transaction-detail-modal";
import { TextInput } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { SearchNormal1, Filter, ArrowLeft, Chart } from "iconsax-reactjs";
import { Button } from "@/src/components/ui/mantine/button";
import { FaDownload } from "react-icons/fa6";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { motion } from "framer-motion";

import { useWmTransactions } from "@/src/hooks/wm/use-wm-transactions";
import { useWmTransactionsStats } from "@/src/hooks/wm/use-wm-transactions-stats";
import { WmTransactionReport, WmTransactionType } from "@/src/api/types/wm";

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

type TabValue = "all" | "withdrawal" | "pledge" | "deposit";

const TABS: { value: TabValue; label: string }[] = [
  { value: "all", label: "All transactions" },
  { value: "withdrawal", label: "Withdrawal" },
  { value: "pledge", label: "Pledge" },
  { value: "deposit", label: "Deposit" },
];

const TAB_TYPE: Record<TabValue, WmTransactionType | undefined> = {
  all: undefined,
  withdrawal: "WITHDRAWAL",
  pledge: "PLEDGE",
  deposit: "DEPOSIT",
};

const fmtDate = (v?: string | null) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString();
};

const toRow = (t: WmTransactionReport) => ({
  id: t.id,
  transactionId: t.transactionId ?? t.reference ?? t.id,
  status: t.status ?? "",
  clientName: t.clientName ?? t.name ?? "—",
  date: fmtDate(t.date ?? t.createdAt),
  type: (t.type ?? "").toString(),
  commodity: t.commodity ?? "—",
  quantity:
    t.quantity == null
      ? "—"
      : typeof t.quantity === "number"
      ? t.quantity.toLocaleString()
      : String(t.quantity),
  receiptId: t.receiptNumber ?? t.receiptId ?? "—",
});

export const WarehouseManagerTransactionDashboard = () => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabValue>("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<{
    type: string;
    id: string;
  } | null>(null);

  const statsQuery = useWmTransactionsStats();
  const { data, isLoading } = useWmTransactions({
    type: TAB_TYPE[activeTab],
    search: debouncedSearch || undefined,
    page,
    limit: 10,
  });

  const items = useMemo(() => data?.items ?? [], [data]);
  const rows = useMemo(() => items.map(toRow), [items]);

  const onView = (id: string) => {
    const raw = items.find((t) => t.id === id);
    setSelected({ type: (raw?.type ?? "").toString(), id });
  };

  return (
    <div className="relative flex flex-col h-full p-6 gap-6 overflow-auto">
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

      {/* Hero header */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }}
        className="relative overflow-hidden rounded-2xl p-5 text-white shadow-[0_14px_38px_-18px_rgba(40,30,160,0.45)] z-10"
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
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-300" />
                </span>
                Live floor
              </span>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight">
                Transaction Report
              </h1>
              <p className="text-xs text-white/75">
                Monitor every movement across the warehouse desk.
              </p>
            </div>
          </div>
          <Button
            variant="primary"
            leftSection={<FaDownload color="#3850d9" size={14} />}
            classNames={{
              root: "!bg-white hover:!bg-white/95 !rounded-lg !shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)]",
              label: "!text-[#3850d9] !font-semibold",
            }}
          >
            Export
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
        className="relative z-10 flex flex-col gap-6"
      >
        {/* Overview Cards */}
        <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
          <TransactionOverviewCards
            stats={statsQuery.data}
            loading={statsQuery.isLoading}
          />
        </motion.div>

        {/* Search and Filters */}
        <motion.div
          variants={fadeUp}
          transition={{ duration: 0.45, ease }}
          className="flex items-center justify-between gap-4"
        >
          <TextInput
            placeholder="Search transaction ID, client, or commodity"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            rightSection={<SearchNormal1 size={16} color="#667085" />}
            classNames={{
              root: "flex-1 max-w-md",
              input: "!h-10 !rounded-lg",
            }}
          />

          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 px-4 py-1.5 text-sm font-medium text-[#344054] hover:bg-gray-50 rounded-lg border border-[#D0D5DD] cursor-pointer bg-white transition-colors">
              <Filter size={20} color="#667085" />
              Filter
            </button>
          </div>
        </motion.div>

        {/* Tabs and Table */}
        <motion.div
          variants={fadeUp}
          transition={{ duration: 0.45, ease }}
          className="flex flex-col gap-4"
        >
          <div className="flex items-center gap-1 bg-white/70 backdrop-blur border border-gray-200/70 rounded-xl p-1 shadow-[0_1px_2px_rgba(16,24,40,0.04)] w-fit">
            {TABS.map((tab) => {
              const active = activeTab === tab.value;
              return (
                <button
                  key={tab.value}
                  onClick={() => {
                    setActiveTab(tab.value);
                    setPage(1);
                  }}
                  className={clsx(
                    "relative px-5 py-1.5 text-sm font-semibold rounded-lg transition-colors duration-200 cursor-pointer",
                    active ? "text-white" : "text-[#667085] hover:text-[#344054]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="wm-txn-tabs-active-pill"
                      className="absolute inset-0 rounded-lg bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 32,
                      }}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Table */}
          <TransactionTable
            transactions={rows}
            loading={isLoading}
            meta={data?.meta}
            page={page}
            onPageChange={setPage}
            onView={onView}
          />
        </motion.div>
      </motion.div>

      <WmTransactionDetailModal
        type={selected?.type ?? null}
        id={selected?.id ?? null}
        onClose={() => setSelected(null)}
      />
    </div>
  );
};
