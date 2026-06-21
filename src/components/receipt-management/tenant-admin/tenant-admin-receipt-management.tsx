"use client";

import { useMemo, useState } from "react";
import { Select } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Notification,
  ReceiptText,
  SearchNormal1,
} from "iconsax-reactjs";
import clsx from "clsx";
import { useRouter } from "next/navigation";

import { useDrawerContext } from "@/src/components/providers/drawer-provider";
import {
  ADMIN_RECEIPT_STATUS_LABELS,
  AdminReceipt,
  AdminReceiptApprovalStatus,
  AdminReceiptStatus,
} from "@/src/api/types/admin-receipts";
import { useAdminReceipts } from "@/src/hooks/admin-receipts/use-admin-receipts";
import { useAdminReceiptStats } from "@/src/hooks/admin-receipts/use-admin-receipt-stats";
import { usePendingApprovals } from "@/src/hooks/admin-receipts/use-pending-approvals";

import { ReceiptApprovalDrawer } from "./receipt-approval-drawer";
import { ReceiptDetailsModal } from "./receipt-details-modal";
import { ReceiptOverviewCards } from "./receipt-overview-cards";
import { ReceiptTable } from "./receipt-table";

type ApprovalTab = "ALL" | AdminReceiptApprovalStatus;

const APPROVAL_TABS: ApprovalTab[] = ["ALL", "PENDING", "APPROVED", "REJECTED"];

const APPROVAL_TAB_LABEL: Record<ApprovalTab, string> = {
  ALL: "All",
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

const STATUS_OPTIONS = Object.entries(ADMIN_RECEIPT_STATUS_LABELS).map(
  ([value, label]) => ({ value, label })
);

const PAGE_LIMIT = 10;

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

export const TenantAdminReceiptManagement = () => {
  const router = useRouter();
  const { openDrawer, closeDrawer } = useDrawerContext();

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [status, setStatus] = useState<AdminReceiptStatus | "">("");
  const [approvalTab, setApprovalTab] = useState<ApprovalTab>("ALL");
  const [page, setPage] = useState(1);

  const [selectedReceipt, setSelectedReceipt] = useState<AdminReceipt | null>(
    null
  );
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const params = useMemo(
    () => ({
      ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
      ...(status ? { status } : {}),
      ...(approvalTab !== "ALL" ? { approvalStatus: approvalTab } : {}),
      page,
      limit: PAGE_LIMIT,
    }),
    [debouncedSearch, status, approvalTab, page]
  );

  const receipts = useAdminReceipts(params);
  const pending = usePendingApprovals();
  const overviewStats = useAdminReceiptStats();

  const items = receipts.data?.items ?? [];
  const meta = receipts.data?.meta;
  // Legacy inline counts (kept as a fallback for the overview cards).
  const legacyStats = receipts.data?.stats;
  const pendingCount = pending.data?.length ?? 0;

  const hasActiveFilters =
    Boolean(debouncedSearch.trim()) ||
    Boolean(status) ||
    approvalTab !== "ALL";
  // Backend sometimes returns only `total` + `limit`; derive totalPages so
  // the pagination control still shows when there's more than one page.
  const totalPages =
    meta?.totalPages ??
    (typeof meta?.total === "number" && meta.total > 0
      ? Math.max(1, Math.ceil(meta.total / PAGE_LIMIT))
      : 1);

  const resetFilters = () => {
    setSearch("");
    setStatus("");
    setApprovalTab("ALL");
    setPage(1);
  };

  const openDetails = (receipt: AdminReceipt) => {
    setSelectedReceipt(receipt);
    setIsDetailsOpen(true);
  };

  const handleViewFromDrawer = (receipt: AdminReceipt) => {
    closeDrawer();
    openDetails(receipt);
  };

  const handleActionNeeded = () => {
    openDrawer({
      component: (
        <ReceiptApprovalDrawer
          onClose={closeDrawer}
          onViewReceipt={handleViewFromDrawer}
        />
      ),
      size: "500px",
    });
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
        <div className="absolute -top-40 -right-32 w-[480px] h-[480px] rounded-full bg-gradient-to-br from-[#7a4cff]/12 via-[#7a4cff]/6 to-transparent blur-3xl" />
        <div className="absolute -bottom-40 -left-32 w-[480px] h-[480px] rounded-full bg-gradient-to-tr from-[#3850d9]/12 via-[#3850d9]/6 to-transparent blur-3xl" />
      </div>

      <div className="relative z-10 flex flex-col gap-6 p-6">
        {/* Gradient hero header */}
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

          <div className="relative flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => router.back()}
                aria-label="Go back"
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/10 border border-white/20 backdrop-blur hover:bg-white/20 transition-colors cursor-pointer"
              >
                <ArrowLeft size={16} color="#fff" />
              </button>
              <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
                <ReceiptText size={20} color="#fff" variant="Bold" />
              </span>
              <div className="flex flex-col gap-1.5">
                <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-300" />
                  </span>
                  Tenant review queue
                </span>
                <h1 className="text-xl md:text-2xl font-bold tracking-tight">
                  Receipt Management
                </h1>
                <p className="text-xs text-white/75">
                  Review and act on warehouse receipts across your tenant —
                  approve, reject, or audit each issuance.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {typeof meta?.total === "number" && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white/10 border border-white/20 backdrop-blur text-white">
                  <span className="font-bold tabular-nums">
                    {meta.total.toLocaleString()}
                  </span>
                  total
                </span>
              )}
              <button
                type="button"
                onClick={handleActionNeeded}
                disabled={pending.isLoading}
                className="inline-flex items-center gap-2 px-4 h-10 text-sm font-semibold text-[#3850d9] bg-white hover:bg-white/95 rounded-lg cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)]"
              >
                <Notification size={15} color="#3850d9" variant="Bold" />
                Action needed
                <span
                  className={`flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold ${
                    pendingCount > 0
                      ? "bg-[#FFFAEB] text-[#B54708] ring-1 ring-inset ring-[#FEDF89]"
                      : "bg-[#F2F4F7] text-[#475467]"
                  }`}
                >
                  {pending.isLoading ? "…" : pendingCount}
                </span>
              </button>
            </div>
          </div>
        </motion.section>

        <motion.div
          initial="hidden"
          animate="show"
          variants={{
            hidden: {},
            show: {
              transition: { staggerChildren: 0.08, delayChildren: 0.05 },
            },
          }}
          className="flex flex-col gap-6"
        >
          {/* Overview cards */}
          <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
            <ReceiptOverviewCards
              stats={overviewStats.data}
              legacyStats={legacyStats}
              pendingCount={pendingCount}
              isLoading={overviewStats.isLoading && receipts.isLoading}
            />
          </motion.div>

          {/* Unified explorer card */}
          <motion.div
            variants={fadeUp}
            transition={{ duration: 0.45, ease }}
            className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] overflow-hidden"
          >
            {/* Filter bar */}
            <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-[#FBFAFF] via-white to-[#FBFAFF] flex items-center justify-between gap-3 flex-wrap">
              {/* Approval status tabs (primary filter) */}
              <div className="flex items-center gap-1 bg-white border border-gray-200/70 rounded-xl p-1 shadow-[0_1px_2px_rgba(16,24,40,0.04)] w-fit">
                {APPROVAL_TABS.map((s) => {
                  const active = approvalTab === s;
                  const showPendingDot = s === "PENDING" && pendingCount > 0;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setApprovalTab(s);
                        setPage(1);
                      }}
                      className={clsx(
                        "relative px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap",
                        active
                          ? "text-white"
                          : "text-[#667085] hover:text-[#344054]"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="receipts-approval-tabs-active"
                          className="absolute inset-0 rounded-lg bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
                          transition={{
                            type: "spring",
                            stiffness: 400,
                            damping: 32,
                          }}
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        {APPROVAL_TAB_LABEL[s]}
                        {showPendingDot && (
                          <span
                            className={`inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold ${
                              active
                                ? "bg-white/20 text-white"
                                : "bg-[#FFFAEB] text-[#B54708] ring-1 ring-inset ring-[#FEDF89]"
                            }`}
                          >
                            {pendingCount}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Search input */}
                <div className="relative">
                  <span className="absolute inset-y-0 left-3 inline-flex items-center pointer-events-none">
                    <SearchNormal1 size={14} color="#667085" />
                  </span>
                  <input
                    type="text"
                    placeholder="Search receipt, client, commodity"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="w-full sm:w-72 h-10 pl-9 pr-3 text-sm rounded-lg border border-[#E5E7EB] bg-white text-[#101828] placeholder:text-[#98A2B3] outline-none transition-all duration-150 focus:border-[#A5B4FC] focus:ring-4 focus:ring-[#4F46E5]/10"
                  />
                </div>

                {/* Receipt status secondary filter */}
                <Select
                  placeholder="All statuses"
                  value={status || null}
                  onChange={(value) => {
                    setStatus((value ?? "") as AdminReceiptStatus | "");
                    setPage(1);
                  }}
                  data={STATUS_OPTIONS}
                  clearable
                  classNames={{
                    input:
                      "!h-10 !rounded-lg border-[#E5E7EB] !w-40 bg-white focus:!border-[#A5B4FC]",
                  }}
                />

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center h-10 px-3 rounded-lg text-xs font-semibold text-[#5925DC] hover:bg-[#F4F3FF] cursor-pointer transition-colors"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>

            {/* Table (flush — outer card supplies chrome) */}
            <ReceiptTable
              receipts={items}
              isLoading={receipts.isLoading}
              isError={receipts.isError}
              isFetching={receipts.isFetching}
              onRetry={() => receipts.refetch()}
              page={page}
              totalPages={totalPages}
              total={meta?.total}
              onPageChange={setPage}
              hasActiveFilters={hasActiveFilters}
              onClearFilters={resetFilters}
              onViewReceipt={openDetails}
              flush
            />
          </motion.div>
        </motion.div>
      </div>

      {/* Receipt Details Modal (handles approve / reject inside) */}
      <ReceiptDetailsModal
        opened={isDetailsOpen}
        receipt={selectedReceipt}
        onClose={() => {
          setIsDetailsOpen(false);
          setSelectedReceipt(null);
        }}
      />
    </div>
  );
};
