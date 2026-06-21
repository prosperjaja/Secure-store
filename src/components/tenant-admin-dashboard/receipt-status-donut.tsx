"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Skeleton } from "@mantine/core";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { ArrowRight2, DocumentText } from "iconsax-reactjs";
import { useRouter } from "next/navigation";

import { useTenantAdminDashboard } from "../../hooks/dashboard/use-tenant-admin-dashboard";
import { EmptyState } from "../shared/empty-state";

type StatusKey = "active" | "liened" | "cancelled";

const ROWS: {
  key: StatusKey;
  label: string;
  color: string;
  ringBg: string;
  tab: string;
}[] = [
  {
    key: "active",
    label: "Active",
    color: "#12B76A",
    ringBg: "bg-[#ECFDF3]",
    tab: "active",
  },
  {
    key: "liened",
    label: "Liened",
    color: "#F79009",
    ringBg: "bg-[#FFFAEB]",
    tab: "liened",
  },
  {
    key: "cancelled",
    label: "Cancelled",
    color: "#F04438",
    ringBg: "bg-[#FEF3F2]",
    tab: "cancelled",
  },
];

/**
 * Receipt status donut. Driven by `receiptStatusOverview` on the dashboard
 * response — totals split into active / liened / cancelled. Each legend
 * row is clickable: routes to the receipt-management page with the
 * corresponding tab preselected, so the dashboard becomes a navigation
 * shortcut into the deeper view.
 */
export const ReceiptStatusDonut = () => {
  const router = useRouter();
  const dashboard = useTenantAdminDashboard();
  const data = dashboard.data?.receiptStatusOverview;

  const total = useMemo(
    () => (data?.active ?? 0) + (data?.liened ?? 0) + (data?.cancelled ?? 0),
    [data]
  );

  const pieData = ROWS.map((r) => ({
    key: r.key,
    name: r.label,
    value: data?.[r.key] ?? 0,
    color: r.color,
  })).filter((d) => d.value > 0);

  const goToReceipts = (tab: string) =>
    router.push(`/receipt-management?tab=${tab}`);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] p-4 flex flex-col gap-3 h-full"
    >
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#FBFAFF] to-[#F4F3FF] text-[#5925DC] ring-1 ring-inset ring-[#E0DDFF]">
            <DocumentText size={18} color="currentColor" variant="Bold" />
          </span>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-base font-bold tracking-tight text-[#101828]">
              Receipt Status
            </h2>
            <p className="text-[11px] text-[#667085]">
              Click any tone to drill in
            </p>
          </div>
        </div>
      </header>

      {dashboard.isLoading ? (
        <Skeleton height={180} radius="md" />
      ) : total === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <EmptyState
            compact
            title="No receipts yet"
            description="Receipt statuses will summarise here."
            icon={<DocumentText size={20} color="#5925DC" variant="Bold" />}
          />
        </div>
      ) : (
        <div className="flex-1 flex flex-col gap-3">
          {/* Donut with centred total */}
          <div className="relative h-[160px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="68%"
                  outerRadius="92%"
                  paddingAngle={pieData.length > 1 ? 3 : 0}
                  stroke="none"
                  startAngle={90}
                  endAngle={-270}
                  isAnimationActive
                >
                  {pieData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold tracking-tight text-[#101828] tabular-nums leading-none">
                {total.toLocaleString()}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-[#667085] mt-1">
                Receipts
              </span>
            </div>
          </div>

          {/* Legend — each row is a clickable button */}
          <div className="flex flex-col gap-1.5">
            {ROWS.map((r) => {
              const value = data?.[r.key] ?? 0;
              const pct = total > 0 ? Math.round((value / total) * 100) : 0;
              return (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => goToReceipts(r.tab)}
                  disabled={value === 0}
                  className="group flex items-center justify-between gap-3 px-2 py-1.5 rounded-lg hover:bg-[#FBFAFF] transition-colors cursor-pointer disabled:cursor-default disabled:hover:bg-transparent"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: r.color }}
                    />
                    <span className="text-[12px] font-medium text-[#101828]">
                      {r.label}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-[#667085] tabular-nums">
                      {pct}%
                    </span>
                    <span className="text-sm font-bold text-[#101828] tabular-nums">
                      {value.toLocaleString()}
                    </span>
                    {value > 0 && (
                      <ArrowRight2
                        size={11}
                        color="#98A2B3"
                        className="transition-transform group-hover:translate-x-0.5"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </motion.div>
  );
};
