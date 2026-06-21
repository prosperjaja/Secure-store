"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Skeleton } from "@mantine/core";
import { ArrowRight2, Buildings2 } from "iconsax-reactjs";
import { useRouter } from "next/navigation";

import { useTenantAdminDashboard } from "../../hooks/dashboard/use-tenant-admin-dashboard";
import { EmptyState } from "../shared/empty-state";

/**
 * Per-warehouse capacity card. Each warehouse renders as a horizontal
 * fill bar with capacity / utilised numbers and a tone-keyed pill so the
 * "this place is full" signal reads at a glance:
 *   - green   under 60% — comfortable
 *   - amber   60-85%    — heads up
 *   - red     85%+      — at-risk capacity
 *
 * Click-through routes to /admin/warehouses for the deeper view; the
 * existing admin warehouses page already supports per-id detail.
 */
export const WarehouseCapacityCard = () => {
  const router = useRouter();
  const dashboard = useTenantAdminDashboard();

  const rows = useMemo(() => {
    const raw = dashboard.data?.warehouseCapacityUtilization ?? [];
    return raw.map((w) => {
      const cap = typeof w.capacityMt === "number" ? w.capacityMt : 0;
      const used = typeof w.utilizedMt === "number" ? w.utilizedMt : 0;
      const pct = cap > 0 ? Math.min(100, Math.round((used / cap) * 100)) : 0;
      return {
        id: w.id ?? w.name ?? "",
        name: w.name ?? "Warehouse",
        capacityMt: cap,
        utilizedMt: used,
        pct,
      };
    });
  }, [dashboard.data?.warehouseCapacityUtilization]);

  const tone = (pct: number) => {
    if (pct >= 85) {
      return {
        bar: "from-[#F04438] to-[#B42318]",
        pill: "bg-[#FEF3F2] text-[#B42318] ring-[#FECDCA]",
        track: "bg-[#FEE4E2]",
      };
    }
    if (pct >= 60) {
      return {
        bar: "from-[#FDB022] to-[#B54708]",
        pill: "bg-[#FFFAEB] text-[#B54708] ring-[#FEDF89]",
        track: "bg-[#FEF0C7]",
      };
    }
    return {
      bar: "from-[#12B76A] to-[#067647]",
      pill: "bg-[#ECFDF3] text-[#067647] ring-[#ABEFC6]",
      track: "bg-[#D1FADF]",
    };
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] p-4 flex flex-col gap-3 h-full"
    >
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#EEF2FF] to-[#F4F3FF] text-[#3850d9] ring-1 ring-inset ring-[#E0DDFF]">
            <Buildings2 size={18} color="currentColor" variant="Bold" />
          </span>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-base font-bold tracking-tight text-[#101828]">
              Warehouse Capacity
            </h2>
            <p className="text-[11px] text-[#667085]">
              How full each location is right now
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => router.push("/warehouse-management")}
          className="group inline-flex items-center gap-1 text-[11px] font-semibold text-[#3850d9] hover:text-[#1d3aa3] cursor-pointer"
        >
          Manage
          <ArrowRight2
            size={12}
            color="currentColor"
            className="transition-transform group-hover:translate-x-0.5"
          />
        </button>
      </header>

      {dashboard.isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} height={52} radius="md" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <EmptyState
            compact
            title="No warehouses yet"
            description="Once your warehouses are configured, their utilisation will appear here."
            icon={<Buildings2 size={20} color="#5925DC" variant="Bold" />}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-3 overflow-auto pr-1">
          {rows.map((w) => {
            const t = tone(w.pct);
            return (
              <div
                key={w.id}
                className="flex flex-col gap-1.5 p-3 rounded-xl border border-gray-100 bg-white hover:border-[#C7C0FF] hover:shadow-[0_4px_12px_-8px_rgba(56,80,217,0.18)] transition-all"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-[#101828] truncate">
                    {w.name}
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ring-1 ring-inset tabular-nums ${t.pill}`}
                  >
                    {w.pct}%
                  </span>
                </div>
                {/* Bar */}
                <div
                  className={`relative h-2 rounded-full overflow-hidden ${t.track}`}
                >
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${w.pct}%` }}
                    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    className={`absolute inset-y-0 left-0 rounded-full bg-gradient-to-r ${t.bar}`}
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] text-[#667085] tabular-nums">
                    {w.utilizedMt.toLocaleString()} /{" "}
                    {w.capacityMt.toLocaleString()} MT
                  </span>
                  <span className="text-[11px] text-[#475467] tabular-nums">
                    {(w.capacityMt - w.utilizedMt).toLocaleString()} MT free
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};
