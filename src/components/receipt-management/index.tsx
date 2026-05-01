"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ReceiptItem, Add } from "iconsax-reactjs";
import { motion } from "framer-motion";

import { StatsCards } from "./stats-cards";
import { SearchTabs, ReceiptTab } from "./search-tabs";
import { ReceiptMgmntTable } from "./receipt-mgmnt-table";
import { ReceiptDetailModal } from "./receipt-detail-modal";

const PAGE_SIZE = 10;

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
    <div className="relative flex h-full overflow-auto">
      {/* Layered decorative backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(15,23,42,0.06) 1px, transparent 0)",
            backgroundSize: "22px 22px",
          }}
        />
        <div className="absolute -top-40 -right-32 w-[520px] h-[520px] rounded-full bg-gradient-to-br from-[#7a4cff]/20 via-[#7a4cff]/10 to-transparent blur-3xl" />
        <div className="absolute -bottom-40 -left-32 w-[520px] h-[520px] rounded-full bg-gradient-to-tr from-[#3850d9]/20 via-[#3850d9]/10 to-transparent blur-3xl" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[420px] h-[420px] rounded-full bg-gradient-to-br from-[#22c55e]/8 to-transparent blur-3xl" />
      </div>

      <div className="relative flex-1 p-6 z-10">
        {/* Hero header */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
          className="relative overflow-hidden rounded-3xl mb-6 p-6 text-white shadow-[0_18px_50px_-20px_rgba(40,30,160,0.5)]"
          style={{
            backgroundImage:
              "radial-gradient(at 18% 22%, rgba(123,76,255,0.85) 0%, transparent 50%), radial-gradient(at 82% 78%, rgba(56,80,217,0.85) 0%, transparent 50%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
          }}
        >
          {/* Decorative orbs */}
          <div className="pointer-events-none absolute -top-24 -right-16 w-72 h-72 rounded-full bg-[#7a4cff]/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 w-80 h-80 rounded-full bg-[#3850d9]/30 blur-3xl" />

          {/* Subtle grid texture */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />

          <div className="relative flex items-center justify-between gap-6">
            <div className="flex items-start gap-3">
              <button
                onClick={() => router.back()}
                aria-label="Go back"
                className="p-2 rounded-xl bg-white/10 border border-white/15 backdrop-blur hover:bg-white/20 transition-colors cursor-pointer"
              >
                <ArrowLeft size={18} color="#fff" />
              </button>
              <div className="flex flex-col gap-2">
                <span className="inline-flex items-center gap-1.5 self-start text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-1 rounded-full text-white/95">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-300" />
                  </span>
                  Live overview
                </span>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
                  Receipt Management
                </h1>
                <p className="text-sm text-white/75 max-w-md">
                  Track, manage and act on every warehouse receipt issued to your account.
                </p>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.18, duration: 0.5, ease }}
              className="hidden lg:flex items-center gap-3"
            >
              <div className="relative flex items-center gap-3 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xl px-4 py-3 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.4)]">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 border border-white/20">
                  <ReceiptItem size={20} color="#fff" variant="Bold" />
                </span>
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase tracking-wider text-white/70 font-semibold">
                    Quick action
                  </span>
                  <span className="text-sm font-semibold text-white">
                    New receipt request
                  </span>
                </div>
                <button
                  type="button"
                  className="ml-2 inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white text-[#3850d9] hover:bg-white/95 transition-colors cursor-pointer shadow-[0_4px_12px_-4px_rgba(0,0,0,0.25)]"
                  aria-label="New"
                >
                  <Add size={18} color="#3850d9" />
                </button>
              </div>
            </motion.div>
          </div>
        </motion.section>

        <motion.div
          initial="hidden"
          animate="show"
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
          }}
          className="flex flex-col gap-6"
        >
          <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
            <StatsCards />
          </motion.div>
          <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
            <SearchTabs value={tab} onChange={handleTabChange} />
          </motion.div>
          <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
            <ReceiptMgmntTable
              tab={tab}
              search={search}
              onSearchChange={handleSearchChange}
              page={page}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
              onView={setSelectedReceiptId}
            />
          </motion.div>
        </motion.div>
      </div>

      <ReceiptDetailModal
        receiptId={selectedReceiptId}
        onClose={() => setSelectedReceiptId(null)}
      />
    </div>
  );
};
