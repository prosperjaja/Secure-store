"use client";

import { useMemo, useState } from "react";
import { Select, TextInput } from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  Chart,
  SearchNormal1,
} from "iconsax-reactjs";
import clsx from "clsx";
import { useRouter } from "next/navigation";

import {
  ADMIN_TRANSACTION_TYPE_LABELS,
  AdminTransactionListParams,
  AdminTransactionType,
} from "../../../api/types/admin-transactions";
import { useAdminTransactions } from "../../../hooks/admin-transactions/use-admin-transactions";
import { useAdminWarehouses } from "../../../hooks/admin-warehouses/use-admin-warehouses";
import { AdminTransactionTable } from "./transaction-table";

type TypeTab = "ALL" | AdminTransactionType;

const TABS: { value: TypeTab; label: string }[] = [
  { value: "ALL", label: "All transactions" },
  ...(
    Object.entries(ADMIN_TRANSACTION_TYPE_LABELS) as [
      AdminTransactionType,
      string,
    ][]
  ).map(([value, label]) => ({ value, label })),
];

const PAGE_LIMIT = 10;

const toIsoDate = (d: Date | null): string | undefined => {
  if (!d) return undefined;
  const year = d.getFullYear();
  const month = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

export const TenantAdminTransactionReports = () => {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<TypeTab>("ALL");
  const [warehouseId, setWarehouseId] = useState<string | null>(null);
  const [clientId, setClientId] = useState<string>("");
  const [from, setFrom] = useState<Date | null>(null);
  const [to, setTo] = useState<Date | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const warehouses = useAdminWarehouses({ limit: 200 });

  const params: AdminTransactionListParams = useMemo(
    () => ({
      ...(activeTab !== "ALL" ? { type: activeTab } : {}),
      ...(warehouseId ? { warehouseId } : {}),
      ...(clientId.trim() ? { clientId: clientId.trim() } : {}),
      ...(from ? { from: toIsoDate(from) } : {}),
      ...(to ? { to: toIsoDate(to) } : {}),
      page,
      limit: PAGE_LIMIT,
    }),
    [activeTab, warehouseId, clientId, from, to, page]
  );

  const transactions = useAdminTransactions(params);

  // Client-side search across reference/client/commodity/counterparty so
  // operators can quickly drill in without an additional API round-trip.
  const filteredItems = useMemo(() => {
    const items = transactions.data?.items ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((t) => {
      const haystack = [
        t.reference,
        t.id,
        t.receiptNumber,
        t.clientName,
        t.commodity,
        t.counterparty,
        t.warehouseName,
      ]
        .filter((s): s is string => Boolean(s))
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [transactions.data, search]);

  const meta = transactions.data?.meta;
  const totalPages = meta?.totalPages ?? 1;

  const warehouseOptions =
    warehouses.data?.items.map((w) => ({ value: w.id, label: w.name })) ?? [];

  const hasActiveFilters =
    activeTab !== "ALL" ||
    Boolean(warehouseId) ||
    Boolean(clientId.trim()) ||
    Boolean(from) ||
    Boolean(to) ||
    Boolean(search.trim());

  const resetFilters = () => {
    setActiveTab("ALL");
    setWarehouseId(null);
    setClientId("");
    setFrom(null);
    setTo(null);
    setSearch("");
    setPage(1);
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

        <div className="relative flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <button
              type="button"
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
                Tenant report
              </span>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight">
                Transaction Reports
              </h1>
              <p className="text-xs text-white/75">
                Withdrawals, loans, and trades across every warehouse in your
                tenant.
              </p>
            </div>
          </div>

          {typeof meta?.total === "number" && (
            <div className="flex items-center gap-2 text-xs text-white/80">
              <span className="inline-flex items-center px-2 py-1 rounded-full bg-white/10 border border-white/20 backdrop-blur font-semibold">
                {meta.total.toLocaleString()} total
              </span>
            </div>
          )}
        </div>
      </motion.section>

      <motion.div
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
        }}
        className="relative z-10 flex flex-col gap-4"
      >
        {/* Type tabs */}
        <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
          <div className="flex items-center gap-1 bg-white/70 backdrop-blur border border-gray-200/70 rounded-xl p-1 shadow-[0_1px_2px_rgba(16,24,40,0.04)] w-fit">
            {TABS.map((tab) => {
              const active = activeTab === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.value);
                    setPage(1);
                  }}
                  className={clsx(
                    "relative px-5 py-1.5 text-sm font-semibold rounded-lg transition-colors duration-200 cursor-pointer",
                    active
                      ? "text-white"
                      : "text-[#667085] hover:text-[#344054]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="admin-txn-tabs-active-pill"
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
        </motion.div>

        {/* Filters bar */}
        <motion.div
          variants={fadeUp}
          transition={{ duration: 0.45, ease }}
          className="flex flex-wrap items-center gap-3"
        >
          <TextInput
            placeholder="Search reference, client, commodity"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftSection={<SearchNormal1 size={16} color="#667085" />}
            classNames={{
              root: "flex-1 min-w-[220px] max-w-md",
              // The shared TextInput module zeroes Mantine's default
              // leftSection spacing, so the icon and placeholder stack at
              // the left edge. Reserve room for the glyph (~36px) and
              // anchor the section there so text starts after it.
              input: "!h-10 !rounded-lg border-[#D0D5DD] !pl-9",
              section: "!w-9 !justify-center",
            }}
          />

          <Select
            placeholder={
              warehouses.isLoading ? "Loading warehouses…" : "All warehouses"
            }
            value={warehouseId}
            onChange={(value) => {
              setWarehouseId(value);
              setPage(1);
            }}
            data={warehouseOptions}
            disabled={warehouses.isLoading}
            clearable
            searchable
            nothingFoundMessage="No warehouses"
            classNames={{
              input: "!h-10 !rounded-lg border-[#D0D5DD] !w-52 bg-white",
            }}
          />

          <TextInput
            placeholder="Client ID (optional)"
            value={clientId}
            onChange={(e) => {
              setClientId(e.target.value);
              setPage(1);
            }}
            classNames={{
              root: "w-44",
              input: "!h-10 !rounded-lg border-[#D0D5DD]",
            }}
          />

          <DateInput
            placeholder="From"
            value={from}
            onChange={(v) => {
              setFrom(v ? new Date(v as unknown as string) : null);
              setPage(1);
            }}
            valueFormat="YYYY-MM-DD"
            leftSection={<Calendar size={14} color="#667085" />}
            classNames={{
              root: "w-40",
              input: "!h-10 !rounded-lg border-[#D0D5DD]",
            }}
            clearable
          />
          <DateInput
            placeholder="To"
            value={to}
            onChange={(v) => {
              setTo(v ? new Date(v as unknown as string) : null);
              setPage(1);
            }}
            valueFormat="YYYY-MM-DD"
            leftSection={<Calendar size={14} color="#667085" />}
            classNames={{
              root: "w-40",
              input: "!h-10 !rounded-lg border-[#D0D5DD]",
            }}
            clearable
          />

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-[#5925DC] hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </motion.div>

        {/* Table */}
        <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
          <AdminTransactionTable
            transactions={filteredItems}
            isLoading={transactions.isLoading}
            isError={transactions.isError}
            isFetching={transactions.isFetching}
            onRetry={() => transactions.refetch()}
            page={page}
            totalPages={totalPages}
            total={meta?.total}
            onPageChange={setPage}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={resetFilters}
          />
        </motion.div>
      </motion.div>
    </div>
  );
};
