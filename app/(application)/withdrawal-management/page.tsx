"use client";

import { Suspense, useMemo, useState } from "react";
import { WithdrawalOverviewCards } from "@/src/components/withdrawal-management/overview-cards";
import { WithdrawalRequestsTable } from "@/src/components/withdrawal-management/withdrawal-requests-table";
import { Modal, TextInput } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import {
  SearchNormal1,
  Filter,
  ArrowLeft,
  CloseCircle,
  Receive,
} from "iconsax-reactjs";
import { FaDownload } from "react-icons/fa6";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import clsx from "clsx";

import { useWmWithdrawals } from "@/src/hooks/wm/use-wm-withdrawals";
import { useWmWithdrawalsStats } from "@/src/hooks/wm/use-wm-withdrawals-stats";
import { useCancelPendingWithdrawal } from "@/src/hooks/withdrawals/use-cancel-pending-withdrawal";
import { WithdrawalDetailModal } from "@/src/components/withdrawal-management/withdrawal-detail-modal";
import { WmWithdrawal } from "@/src/api/types/wm";

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];
const fadeUp = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } };

type Tab = "all" | "pending" | "approved" | "completed";

const fmtDate = (v?: string | null) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString();
};

const toRow = (w: WmWithdrawal) => ({
  id: w.id,
  receiptId:
    w.receiptNumber ??
    w.withdrawalNumber ??
    w.withdrawalCode ??
    w.reference ??
    w.id,
  name: w.clientName ?? w.name ?? w.clientCode ?? "—",
  commodity: w.commodity ?? "—",
  quantity:
    w.quantity == null
      ? "—"
      : typeof w.quantity === "number"
      ? w.quantity.toLocaleString()
      : w.quantity,
  netWeight:
    typeof w.netWeightMt === "number"
      ? `${w.netWeightMt}mt`
      : w.unit && w.quantity != null
      ? `${w.quantity} ${w.unit}`
      : "—",
  grade: w.grade ?? "—",
  requestDate: fmtDate(w.requestedAt ?? w.requestDate ?? w.createdAt),
  // Raw timestamp threaded down so the row can compute the 30-min
  // PENDING_PAYMENT TTL hint without re-parsing the localised string.
  requestedAtIso: w.requestedAt ?? w.requestDate ?? w.createdAt ?? null,
  status: w.status ?? undefined,
});

const TAB_VALUES: Tab[] = ["all", "pending", "approved", "completed"];
const parseTab = (raw: string | null): Tab => {
  if (raw && (TAB_VALUES as string[]).includes(raw)) return raw as Tab;
  return "all";
};

/**
 * `useSearchParams()` (used inside `WithdrawalManagementPageInner` to read the
 * `?tab=` / `?search=` deep-link state) requires a Suspense boundary above it
 * for Next.js's static prerender to succeed — otherwise the build fails with
 * "useSearchParams() should be wrapped in a suspense boundary". Wrap the
 * actual page contents in Suspense and export that as the route default.
 */
export default function WithdrawalManagementPage() {
  return (
    <Suspense fallback={null}>
      <WithdrawalManagementPageInner />
    </Suspense>
  );
}

function WithdrawalManagementPageInner() {
  const router = useRouter();
  // Read deep-link state from URL — lets surfaces like the client-detail
  // "Action needed" button drop the WM straight onto the right tab with the
  // search pre-filled for that client.
  const searchParams = useSearchParams();
  const initialTab = parseTab(searchParams.get("tab"));
  const initialSearch = searchParams.get("search") ?? "";

  const [activeTab, setActiveTab] = useState<Tab>(initialTab);
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);
  const [selectedWithdrawalId, setSelectedWithdrawalId] = useState<
    string | null
  >(null);
  // Cancel-confirmation state. We hold the id of the row the WM clicked
  // "Cancel request" on so the modal can preview which one is about to be
  // killed before the hit fires.
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const cancelMutation = useCancelPendingWithdrawal();

  const statsQuery = useWmWithdrawalsStats();
  // "approved" is a UI-only tab — the backend's `tab` param only knows
  // all/pending/completed, so we translate to the real status filter.
  // The list endpoint accepts `status` directly per WmWithdrawalListParams.
  const isApprovedTab = activeTab === "approved";
  const { data, isLoading, isError, refetch } = useWmWithdrawals({
    tab: isApprovedTab ? undefined : activeTab,
    status: isApprovedTab ? "APPROVED" : undefined,
    search: debouncedSearch || undefined,
    page,
    limit: 10,
  });

  const rows = useMemo(() => (data?.items ?? []).map(toRow), [data]);

  const tabCount = (tab: Tab): number | undefined => {
    const s = statsQuery.data;
    if (!s) return undefined;
    if (tab === "all") return s.all ?? s.total;
    if (tab === "pending") return s.pending;
    if (tab === "approved") return s.approved;
    return s.completed;
  };

  const TABS: { key: Tab; label: string }[] = [
    { key: "all", label: "All withdrawals" },
    { key: "pending", label: "Pending request receipt" },
    { key: "approved", label: "Awaiting dispatch" },
    { key: "completed", label: "Completed" },
  ];

  return (
    <div className="relative flex-1 min-h-full w-full p-6 flex flex-col gap-6 overflow-x-hidden">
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
        className="relative z-10 shrink-0 overflow-hidden rounded-2xl p-5 text-white shadow-[0_14px_38px_-18px_rgba(40,30,160,0.45)]"
        style={{
          backgroundImage:
            "radial-gradient(at 18% 22%, rgba(123,76,255,0.85) 0%, transparent 50%), radial-gradient(at 82% 78%, rgba(56,80,217,0.85) 0%, transparent 50%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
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

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              aria-label="Go back"
              className="p-2 rounded-xl bg-white/10 border border-white/15 backdrop-blur hover:bg-white/20 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft size={18} color="#fff" />
            </button>
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur shrink-0">
              <Receive size={22} color="#fff" variant="Bold" />
            </span>
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-300" />
                </span>
                Withdrawal desk
              </span>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight">
                Withdrawal management
              </h1>
              <p className="text-xs text-white/75">
                Review requests, approve releases and track dispatches.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 h-10 text-sm font-semibold text-[#3850d9] hover:bg-white/95 transition-colors cursor-pointer shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)] shrink-0"
          >
            <FaDownload color="#3850d9" size={14} />
            Export
          </button>
        </div>
      </motion.section>

      <motion.div
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.07, delayChildren: 0.04 } },
        }}
        className="relative z-10 flex flex-col gap-6"
      >
        {/* Overview Cards */}
        <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
          <WithdrawalOverviewCards
            stats={statsQuery.data}
            loading={statsQuery.isLoading}
          />
        </motion.div>

        {/* Search and Filters */}
        <motion.div
          variants={fadeUp}
          transition={{ duration: 0.45, ease }}
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <TextInput
            placeholder="Search receipt ID, client, or commodity"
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

          <button className="inline-flex items-center gap-2 px-3.5 h-10 cursor-pointer text-sm font-semibold text-[#344054] hover:bg-gray-50 rounded-lg border border-[#D0D5DD] bg-white transition-colors shrink-0">
            <Filter size={16} color="#667085" />
            Filter
          </button>
        </motion.div>

        {/* Tabs and Table */}
        <motion.div
          variants={fadeUp}
          transition={{ duration: 0.45, ease }}
          className="flex flex-col gap-4 min-w-0"
        >
          {/* Tabs — elevated segmented control */}
          <div className="inline-flex items-center gap-1 bg-[#F2F4F7] rounded-xl p-1 w-fit">
            {TABS.map((t) => {
              const active = activeTab === t.key;
              const count = tabCount(t.key);
              return (
                <button
                  key={t.key}
                  onClick={() => {
                    setActiveTab(t.key);
                    setPage(1);
                  }}
                  className={clsx(
                    "px-5 py-1.5 text-sm font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-2",
                    active
                      ? "bg-white text-[#101828] shadow-sm ring-1 ring-black/[0.04]"
                      : "text-[#667085] hover:text-[#344054]"
                  )}
                >
                  {t.label}
                  {count !== undefined && (
                    <span
                      className={clsx(
                        "px-2 py-0.5 text-[11px] font-bold rounded-full tabular-nums",
                        active
                          ? "bg-[#F4F3FF] text-[#5925DC]"
                          : "bg-white/70 text-[#667085]"
                      )}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Table */}
          {isError ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] py-16 flex flex-col items-center gap-3 text-center">
              <p className="text-sm text-[#B42318]">
                Couldn&apos;t load withdrawal requests.
              </p>
              <button
                className="inline-flex items-center h-9 px-4 text-sm font-semibold text-white rounded-lg bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] hover:opacity-95 shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] cursor-pointer"
                onClick={() => refetch()}
              >
                Try again
              </button>
            </div>
          ) : (
            <WithdrawalRequestsTable
              requests={rows}
              loading={isLoading}
              meta={data?.meta}
              page={page}
              onPageChange={setPage}
              onView={setSelectedWithdrawalId}
              onCancel={setCancelTargetId}
            />
          )}
        </motion.div>
      </motion.div>

      <WithdrawalDetailModal
        withdrawalId={selectedWithdrawalId}
        onClose={() => setSelectedWithdrawalId(null)}
      />

      {/* Cancel-confirmation — gates a destructive action behind one click
          and explains the BE behaviour ("receipt stays untouched") so the
          WM doesn't fear they're voiding the deposit too. */}
      <Modal
        opened={Boolean(cancelTargetId)}
        onClose={() => {
          if (cancelMutation.isPending) return;
          setCancelTargetId(null);
        }}
        centered
        size="md"
        radius="lg"
        withCloseButton={false}
        overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
        transitionProps={{ transition: "pop", duration: 220 }}
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#FEF3F2] text-[#B42318] flex-shrink-0">
              <CloseCircle size={20} color="currentColor" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5">
              <h3 className="text-base font-bold tracking-tight text-[#101828]">
                Cancel this withdrawal?
              </h3>
              <p className="text-sm text-[#475467] leading-relaxed">
                The request will be marked rejected and removed from the
                client&apos;s pending queue. The underlying receipt stays
                untouched — no ledger work happens for unconfirmed payments.
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelTargetId(null)}
              disabled={cancelMutation.isPending}
              className="inline-flex items-center h-10 px-4 text-sm font-semibold text-[#344054] rounded-lg border border-[#D0D5DD] bg-white hover:bg-gray-50 cursor-pointer disabled:opacity-60"
            >
              Keep request
            </button>
            <button
              type="button"
              onClick={() => {
                if (!cancelTargetId) return;
                cancelMutation.mutate(
                  { id: cancelTargetId },
                  { onSuccess: () => setCancelTargetId(null) }
                );
              }}
              disabled={cancelMutation.isPending}
              className="inline-flex items-center h-10 px-4 text-sm font-semibold text-white rounded-lg bg-gradient-to-br from-[#B42318] to-[#912018] hover:opacity-95 cursor-pointer shadow-[0_6px_18px_-6px_rgba(180,35,24,0.5)] disabled:opacity-60"
            >
              {cancelMutation.isPending ? "Cancelling…" : "Yes, cancel"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
