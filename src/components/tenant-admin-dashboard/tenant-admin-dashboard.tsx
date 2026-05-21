"use client";

import { useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { motion } from "framer-motion";
import {
  Add,
  ArrowRight2,
  Calendar,
  Element4,
  People,
  SearchNormal1,
} from "iconsax-reactjs";
import { useRouter } from "next/navigation";

import { useAuth } from "../../contexts/auth-context";
import { formatGreeting } from "../../lib/greeting";
import { useManagers } from "../../hooks/managers/use-managers";
import {
  Manager,
  ManagerCredentials,
  managerFullName,
} from "../../api/types/managers";
import { Button } from "../ui/mantine/button";
import { useDrawerContext } from "../providers/drawer-provider";
import { AddManagerForm } from "../managers/add-manager/add-manager-form";
import { ManagerCredentialsModal } from "../managers/manager-credentials-modal";

import { AssignedManagersTable } from "./assigned-managers-table";
import { RecentActivities } from "./recent-activities";
import { TenantAdminOverviewCards } from "./overview-cards";

const RECENT_MANAGERS_LIMIT = 10;

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

const formatDateLong = (date = new Date()): string =>
  date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

export const TenantAdminDashboard = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { openDrawer, closeDrawer } = useDrawerContext();

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);

  // One-time credentials reveal after a successful manager creation. Mirrors
  // the wiring on /managers — the drawer just closes, the modal owns the
  // visibility of the temporary password.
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

  const today = new Date();
  const greeting = formatGreeting(user?.firstName, today);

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
                <Element4 size={20} color="#fff" variant="Bold" />
              </span>
              <div className="flex flex-col gap-1.5">
                <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-300" />
                  </span>
                  Tenant overview
                </span>
                <h1 className="text-xl md:text-2xl font-bold tracking-tight">
                  {greeting}
                </h1>
                <p className="text-xs text-white/75 inline-flex items-center gap-1.5">
                  <Calendar size={12} color="#fff" />
                  {formatDateLong(today)}
                </p>
              </div>
            </div>

            <Button
              onClick={handleAddNewManager}
              leftSection={<Add size={16} color="#3850d9" />}
              classNames={{
                root: "!bg-white hover:!bg-white/95 !rounded-lg !h-10 !px-4 !shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)]",
                label: "!text-[#3850d9] !font-semibold",
              }}
            >
              Add new manager
            </Button>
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
          {/* Overview Section - Cards and Recent Activities */}
          <motion.div
            variants={fadeUp}
            transition={{ duration: 0.45, ease }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            {/* Both columns share an explicit height at lg+ so they line up
                perfectly. The activities body scrolls inside. */}
            <div className="lg:col-span-2 lg:h-[316px]">
              <TenantAdminOverviewCards />
            </div>
            <div className="lg:col-span-1 lg:h-[316px] lg:flex">
              <RecentActivities />
            </div>
          </motion.div>

          {/* Managers section — header bar visually attached to the table */}
          <motion.div
            variants={fadeUp}
            transition={{ duration: 0.45, ease }}
            className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] overflow-hidden"
          >
            {/* Header bar */}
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
                    Showing latest {RECENT_MANAGERS_LIMIT} added · click any
                    row to view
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

            {/* Assigned Managers Table (nested — drops its own card chrome) */}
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
