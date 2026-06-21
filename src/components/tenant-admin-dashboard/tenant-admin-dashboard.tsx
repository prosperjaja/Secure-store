"use client";

import { useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { motion } from "framer-motion";
import { ArrowRight2, People, SearchNormal1 } from "iconsax-reactjs";
import { useRouter } from "next/navigation";

import { useManagers } from "../../hooks/managers/use-managers";
import {
  Manager,
  ManagerCredentials,
  managerFullName,
} from "../../api/types/managers";
import { useDrawerContext } from "../providers/drawer-provider";
import { AddManagerForm } from "../managers/add-manager/add-manager-form";
import { ManagerCredentialsModal } from "../managers/manager-credentials-modal";

import { AssignedManagersTable } from "./assigned-managers-table";
import { RecentActivities } from "./recent-activities";
import { TenantAdminHero } from "./tenant-admin-hero";
import { CommodityMovementCard } from "./commodity-movement-card";
import { WarehouseCapacityCard } from "./warehouse-capacity-card";
import { ReceiptStatusDonut } from "./receipt-status-donut";
import { StorageDistributionCard } from "./storage-distribution-card";

const RECENT_MANAGERS_LIMIT = 10;

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

/**
 * Redesigned tenant-admin dashboard.
 *
 * Layout, top-down:
 *   1. Hero — greeting + inline KPI chips (clients / commodity / pending)
 *      + Add Manager CTA. Collapses the old "4 stat cards" into the
 *      gradient banner so the page opens with insight, not chrome.
 *   2. Row 1 (12 cols, full width) — CommodityMovementCard. Deposits vs
 *      withdrawals over time with a 1M/3M/6M/All range picker.
 *   3. Row 2 (8 + 4) — WarehouseCapacityCard (left) shows per-warehouse
 *      utilisation bars with green/amber/red tone keying; ReceiptStatusDonut
 *      (right) shows active/liened/cancelled split, each legend row
 *      click-throughs to the receipt-management page with the tab preset.
 *   4. Row 3 (6 + 6) — StorageDistributionCard (left) ranks top-5
 *      commodities by volume with brand-warm horizontal bars; the existing
 *      RecentActivities feed (right) drops in unchanged.
 *   5. Footer — Recent Managers table (unchanged behaviour) now with
 *      PersonAvatar so the chrome matches the rest of the page.
 *
 * Every chart card pulls from `useTenantAdminDashboard()` — same query as
 * before, the BE was already shipping `commodityMovement`,
 * `warehouseCapacityUtilization`, `storageDistribution` and
 * `receiptStatusOverview` that the previous page wasn't rendering.
 */
export const TenantAdminDashboard = () => {
  const router = useRouter();
  const { openDrawer, closeDrawer } = useDrawerContext();

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);

  // One-time credentials reveal after a successful manager creation —
  // unchanged from the previous implementation.
  const [credentials, setCredentials] = useState<ManagerCredentials | null>(
    null
  );
  const [credentialManager, setCredentialManager] = useState<Manager | null>(
    null
  );

  const params = useMemo(
    () => ({
      ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
      page: 1,
      limit: RECENT_MANAGERS_LIMIT,
    }),
    [debouncedSearch]
  );

  const managers = useManagers(params);
  const items = managers.data?.items ?? [];

  const handleAddNewManager = () => {
    openDrawer({
      component: (
        <AddManagerForm
          onClose={closeDrawer}
          onCreated={(manager, creds) => {
            closeDrawer();
            setCredentialManager(manager ?? null);
            setCredentials(creds);
          }}
        />
      ),
      size: "70%",
    });
  };

  const handleSeeAll = () => router.push("/managers");

  return (
    <div className="relative flex-1 flex flex-col overflow-auto">
      {/* Decorative backdrop — subtle dot grid + corner glows. */}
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

      <div className="relative z-10 flex flex-col gap-4 p-5">
        {/* 1) Hero */}
        <TenantAdminHero onAddNewManager={handleAddNewManager} />

        {/* 2) Row 1 — full-width movement chart */}
        <motion.div
          initial="hidden"
          animate="show"
          variants={fadeUp}
          transition={{ duration: 0.45, ease, delay: 0.05 }}
        >
          <CommodityMovementCard />
        </motion.div>

        {/* 3) Row 2 — capacity (8) + receipt status (4) */}
        <motion.div
          initial="hidden"
          animate="show"
          variants={fadeUp}
          transition={{ duration: 0.45, ease, delay: 0.1 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-4"
        >
          <div className="lg:col-span-8">
            <WarehouseCapacityCard />
          </div>
          <div className="lg:col-span-4">
            <ReceiptStatusDonut />
          </div>
        </motion.div>

        {/* 4) Row 3 — storage distribution (6) + recent activities (6) */}
        <motion.div
          initial="hidden"
          animate="show"
          variants={fadeUp}
          transition={{ duration: 0.45, ease, delay: 0.15 }}
          className="grid grid-cols-1 lg:grid-cols-2 gap-4"
        >
          <StorageDistributionCard />
          <RecentActivities />
        </motion.div>

        {/* 5) Recent Managers table */}
        <motion.div
          initial="hidden"
          animate="show"
          variants={fadeUp}
          transition={{ duration: 0.45, ease, delay: 0.2 }}
          className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-[#FBFAFF] via-white to-[#FBFAFF] flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#EEF2FF] to-[#F4F3FF] text-[#5925DC] ring-1 ring-inset ring-[#E0DDFF]">
                <People size={18} color="currentColor" variant="Bold" />
              </span>
              <div className="flex flex-col leading-tight">
                <h2 className="text-base font-bold text-[#101828] tracking-tight">
                  Recent Managers
                </h2>
                <span className="text-[11px] font-medium text-[#667085]">
                  Showing latest {RECENT_MANAGERS_LIMIT} added · click any row
                  to view
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <span className="absolute inset-y-0 left-3 inline-flex items-center pointer-events-none">
                  <SearchNormal1 size={14} color="#667085" />
                </span>
                <input
                  type="text"
                  placeholder="Search managers"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full sm:w-72 h-10 pl-9 pr-3 text-sm rounded-lg border border-[#E5E7EB] bg-white text-[#101828] placeholder:text-[#98A2B3] outline-none transition-all duration-150 focus:border-[#A5B4FC] focus:ring-4 focus:ring-[#4F46E5]/10"
                />
              </div>
              <button
                type="button"
                onClick={handleSeeAll}
                className="group inline-flex items-center gap-1.5 h-10 pl-3.5 pr-3 bg-[#F4F3FF] text-[#5925DC] ring-1 ring-inset ring-[#E0DDFF] hover:bg-[#EAE7FF] rounded-lg cursor-pointer transition-colors"
              >
                <span className="text-sm font-semibold">See all</span>
                <ArrowRight2
                  size={14}
                  color="currentColor"
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </button>
            </div>
          </div>

          <AssignedManagersTable
            managers={items}
            isLoading={managers.isLoading}
            isError={managers.isError}
            isFetching={managers.isFetching}
            onRetry={() => managers.refetch()}
            onSeeAll={handleSeeAll}
            flush
          />
        </motion.div>
      </div>

      {/* One-time credentials reveal after a successful manager creation. */}
      <ManagerCredentialsModal
        opened={Boolean(credentials)}
        managerName={
          credentialManager ? managerFullName(credentialManager) : null
        }
        credentials={credentials}
        context="create"
        onClose={() => {
          setCredentials(null);
          setCredentialManager(null);
        }}
      />
    </div>
  );
};
