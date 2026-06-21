"use client";

import { motion } from "framer-motion";
import { Add, House2 } from "iconsax-reactjs";

import { OverviewCards } from "./overview-cards";
import { CommodityMovementChart } from "./commodity-movement-chart";
import { WRPStatusOverview } from "./wrp-status-overview";
import { WarehouseCapacity } from "./warehouse-capacity";
import { RegisteredClients } from "./registered-clients";
import { RecentActivities } from "./recent-activities";
import { StorageDistribution } from "./storage-distribution";
import { useDrawerContext } from "../providers/drawer-provider";
import { RegisterClientForm } from "./register-client-form";
import { useAuth } from "../../contexts/auth-context";
import { useWmDashboard } from "../../hooks/wm/use-wm-dashboard";
import { formatGreeting } from "../../lib/greeting";

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

export const WarehouseManagerDashboard = () => {
  const { setDrawerState } = useDrawerContext();
  const { data, isLoading } = useWmDashboard();
  const { user } = useAuth();
  const greeting = formatGreeting(user?.firstName);

  const handleAddClient = () => {
    setDrawerState({
      opened: true,
      component: <RegisterClientForm />,
      size: "60%",
    });
  };

  return (
    /* Both `flex-1` (grow to fill the template's flex column) and
       `min-h-full` (fallback for any code path that wraps this in a
       non-flex parent) so the decorative backdrop covers the full
       visible area whether the content is short or scrolled. App shell
       (template.tsx) still owns the actual scroll. */
    <div className="relative flex-1 min-h-full w-full p-5 flex flex-col gap-4 overflow-x-hidden">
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

      {/* Hero header — never shrinks */}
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
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur shrink-0">
              <House2 size={22} color="#fff" variant="Bold" />
            </span>
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-300" />
                </span>
                Warehouse desk
              </span>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight">
                {greeting}
              </h1>
              <p className="text-xs text-white/75">
                A live snapshot of clients, storage and movement across your
                warehouses.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleAddClient}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 h-10 text-sm font-semibold text-[#3850d9] hover:bg-white/95 transition-colors cursor-pointer shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)] shrink-0"
          >
            <Add size={18} color="#3850d9" />
            Add client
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
        className="relative z-10 flex flex-col gap-4"
      >
        {/* Overview cards — full width, 4-up on xl */}
        <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
          <OverviewCards cards={data?.cards} loading={isLoading} />
        </motion.div>

        {/* Movement chart (wide) + receipt status (narrow) */}
        <motion.div
          variants={fadeUp}
          transition={{ duration: 0.45, ease }}
          className="grid grid-cols-1 xl:grid-cols-3 gap-4"
        >
          <div className="xl:col-span-2 min-w-0">
            <CommodityMovementChart />
          </div>
          <div className="min-w-0">
            <WRPStatusOverview
              data={data?.receiptStatusOverview}
              loading={isLoading}
            />
          </div>
        </motion.div>

        {/* Distribution / capacity / activity — never narrower than ~1/3 */}
        <motion.div
          variants={fadeUp}
          transition={{ duration: 0.45, ease }}
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
        >
          <StorageDistribution
            data={data?.storageDistribution}
            loading={isLoading}
          />
          <WarehouseCapacity
            data={data?.warehouseCapacityUtilization}
            loading={isLoading}
          />
          <RecentActivities
            data={data?.recentActivities}
            loading={isLoading}
          />
        </motion.div>

        {/* Registered Clients */}
        <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
          <RegisteredClients onAddClient={handleAddClient} />
        </motion.div>
      </motion.div>
    </div>
  );
};
