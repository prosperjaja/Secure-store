"use client";

import { useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { motion } from "framer-motion";
import { Add, Building, SearchNormal1 } from "iconsax-reactjs";
import clsx from "clsx";

import { WarehouseOverviewCards } from "@/src/components/warehouse-management/overview-cards";
import { WarehousesTable } from "@/src/components/warehouse-management/warehouses-table";
import { Button } from "@/src/components/ui/mantine/button";
import { useDrawerContext } from "@/src/components/providers/drawer-provider";
import { AddWarehouseForm } from "@/src/components/warehouse-management/add-warehouse/add-warehouse-form";
import { AdminWarehouseStatus } from "@/src/api/types/admin-warehouses";
import { useAdminWarehouses } from "@/src/hooks/admin-warehouses/use-admin-warehouses";
import { FinancierWarehouses } from "@/src/components/financier-warehouses";
import { useAuth } from "@/src/contexts/auth-context";
import { UserRole } from "@/src/types/auth";

type StatusFilter = "ALL" | AdminWarehouseStatus;

const STATUS_FILTERS: StatusFilter[] = [
  "ALL",
  "ACTIVE",
  "INACTIVE",
  "MAINTENANCE",
];

const STATUS_FILTER_LABEL: Record<StatusFilter, string> = {
  ALL: "All",
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  MAINTENANCE: "Maintenance",
};

const PAGE_LIMIT = 10;

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

function TenantWarehouseManagement() {
  const { openDrawer, closeDrawer } = useDrawerContext();

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [page, setPage] = useState(1);

  const params = useMemo(
    () => ({
      ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
      ...(status !== "ALL" ? { status } : {}),
      page,
      limit: PAGE_LIMIT,
    }),
    [debouncedSearch, status, page]
  );

  const warehouses = useAdminWarehouses(params);
  const items = warehouses.data?.items ?? [];
  const meta = warehouses.data?.meta;
  const stats = warehouses.data?.stats;

  const hasActiveFilters = Boolean(debouncedSearch.trim()) || status !== "ALL";
  // Backend sometimes returns only `total` + `limit`; derive totalPages so
  // the pagination control still shows when there's more than one page.
  const totalPages =
    meta?.totalPages ??
    (typeof meta?.total === "number" && meta.total > 0
      ? Math.max(1, Math.ceil(meta.total / PAGE_LIMIT))
      : 1);

  const resetFilters = () => {
    setSearch("");
    setStatus("ALL");
    setPage(1);
  };

  const handleAddNewWarehouse = () => {
    openDrawer({
      component: (
        <AddWarehouseForm
          onClose={closeDrawer}
          onCreated={() => closeDrawer()}
        />
      ),
      size: "55%",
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

          <div className="relative flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-start gap-3">
              <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
                <Building size={20} color="#fff" variant="Bold" />
              </span>
              <div className="flex flex-col gap-1.5">
                <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95">
                  Tenant network
                </span>
                <h1 className="text-xl md:text-2xl font-bold tracking-tight">
                  Warehouses
                </h1>
                <p className="text-xs text-white/75">
                  Manage and monitor every warehouse in your network — capacity,
                  managers, and linked commodities.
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
              <Button
                onClick={handleAddNewWarehouse}
                leftSection={<Add size={16} color="#3850d9" />}
                classNames={{
                  root: "!bg-white hover:!bg-white/95 !rounded-lg !h-10 !px-4 !shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)]",
                  label: "!text-[#3850d9] !font-semibold",
                }}
              >
                Add new warehouse
              </Button>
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
            <WarehouseOverviewCards
              stats={stats}
              isLoading={warehouses.isLoading}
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
              {/* Status tabs */}
              <div className="flex items-center gap-1 bg-white border border-gray-200/70 rounded-xl p-1 shadow-[0_1px_2px_rgba(16,24,40,0.04)] w-fit">
                {STATUS_FILTERS.map((s) => {
                  const active = status === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setStatus(s);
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
                          layoutId="warehouses-status-tabs-active"
                          className="absolute inset-0 rounded-lg bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
                          transition={{
                            type: "spring",
                            stiffness: 400,
                            damping: 32,
                          }}
                        />
                      )}
                      <span className="relative z-10">
                        {STATUS_FILTER_LABEL[s]}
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
                    placeholder="Search by name, code or location"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    className="w-full sm:w-80 h-10 pl-9 pr-3 text-sm rounded-lg border border-[#E5E7EB] bg-white text-[#101828] placeholder:text-[#98A2B3] outline-none transition-all duration-150 focus:border-[#A5B4FC] focus:ring-4 focus:ring-[#4F46E5]/10"
                  />
                </div>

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
            <WarehousesTable
              warehouses={items}
              isLoading={warehouses.isLoading}
              isError={warehouses.isError}
              isFetching={warehouses.isFetching}
              onRetry={() => warehouses.refetch()}
              page={page}
              totalPages={totalPages}
              total={meta?.total}
              onPageChange={setPage}
              hasActiveFilters={hasActiveFilters}
              onClearFilters={resetFilters}
              onAdd={handleAddNewWarehouse}
              flush
            />
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

export default function WarehouseManagementPage() {
  const { user } = useAuth();

  if (user?.role === UserRole.FINANCIER) return <FinancierWarehouses />;
  return <TenantWarehouseManagement />;
}
