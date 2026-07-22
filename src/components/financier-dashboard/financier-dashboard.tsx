"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Bank, DocumentText, Wallet } from "iconsax-reactjs";

import { useAuth } from "../../contexts/auth-context";
import { useFinancierDashboard } from "../../hooks/financier/use-financier-dashboard";
import { formatGreeting } from "../../lib/greeting";
import { ExposureBreakdown } from "./exposure-breakdown";
import { OverviewStatCards } from "./overview-stat-cards";
import { PendingQueuesCard } from "./pending-queues-card";
import { RecentActivity } from "./recent-activity";

export const FinancierDashboard = () => {
  const { user } = useAuth();
  const router = useRouter();
  const greeting = formatGreeting(user?.firstName);
  const { data: summary, isLoading } = useFinancierDashboard();

  return (
    <div className="flex flex-col h-full p-6 gap-6 overflow-auto bg-[#F9FAFB]">
      {/* Gradient hero header */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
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
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur flex-shrink-0">
              <Bank size={20} color="#fff" variant="Bold" />
            </span>
            <div className="flex flex-col gap-1.5">
              <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95">
                Financier desk
              </span>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight">
                {greeting}
              </h1>
              <p className="text-xs text-white/75 max-w-lg">
                Your live collateral position — pledges, liens, and coverage at
                a glance.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => router.push("/transaction-reports")}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-white/10 border border-white/20 backdrop-blur rounded-lg hover:bg-white/20 transition-colors cursor-pointer"
            >
              <DocumentText size={16} color="#fff" />
              View Report
            </button>
            <button
              type="button"
              onClick={() => router.push("/pledge-requests")}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#3850d9] bg-white rounded-lg shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)] hover:bg-white/95 transition-colors cursor-pointer"
            >
              <Wallet size={16} color="#3850d9" />
              Review Pledges
            </button>
          </div>
        </div>
      </motion.section>

      {/* Exposure summary */}
      <OverviewStatCards summary={summary} loading={isLoading} />

      {/* Work queue + exposure split */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <PendingQueuesCard />
        </div>
        <div className="xl:col-span-1">
          <ExposureBreakdown summary={summary} loading={isLoading} />
        </div>
      </div>

      {/* Activity feed */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <RecentActivity
            items={summary?.recentActivity}
            loading={isLoading}
          />
        </div>
      </div>
    </div>
  );
};
