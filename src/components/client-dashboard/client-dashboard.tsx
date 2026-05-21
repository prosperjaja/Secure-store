"use client";

import { motion } from "framer-motion";
import { Calendar } from "iconsax-reactjs";

import { ClientDashboardCards } from "./client-dashboard-cards";
import { ClientDashboardCharts } from "./client-dashboard-charts";
import { ClientDashboardTable } from "./client-dashboard-table";
import { QuickActions } from "./quick-actions";
import { useAuth } from "../../contexts/auth-context";
import { getTimeOfDayGreeting } from "../../lib/greeting";

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const formatToday = () =>
  new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

export const ClientDashboard = () => {
  const { user } = useAuth();
  const greeting = getTimeOfDayGreeting();
  const firstName = user?.firstName?.trim();

  return (
    <div className="relative flex flex-col h-full p-4 gap-4 overflow-auto">
      {/* Layered decorative backdrop */}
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

      <motion.div
        initial="hidden"
        animate="show"
        variants={fadeUp}
        transition={{ duration: 0.45, ease }}
        className="relative z-10 flex items-start justify-between gap-4"
      >
        <div className="flex flex-col gap-0.5">
          <h3 className="text-2xl font-semibold tracking-tight text-[#0E1C43]">
            {greeting}
            {firstName && (
              <>
                ,{" "}
                <span className="bg-gradient-to-r from-[#3850d9] to-[#7a4cff] bg-clip-text text-transparent">
                  {firstName}
                </span>
              </>
            )}
          </h3>
          <p className="text-sm text-[#667085]">
            Here&apos;s what&apos;s happening with your warehouse today
          </p>
        </div>
        <div className="hidden md:inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white/80 backdrop-blur px-3 py-1.5 text-xs font-medium text-[#475467] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <Calendar size={14} color="#475467" />
          {formatToday()}
        </div>
      </motion.div>

      <motion.section
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
        }}
        className="relative z-10 flex flex-col flex-1 gap-4"
      >
        <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
          <QuickActions />
        </motion.div>
        <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
          <ClientDashboardCards />
        </motion.div>
        <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
          <ClientDashboardCharts />
        </motion.div>
        <motion.div
          variants={fadeUp}
          transition={{ duration: 0.45, ease }}
          className="flex flex-1"
        >
          <ClientDashboardTable />
        </motion.div>
      </motion.section>
    </div>
  );
};
