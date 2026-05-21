"use client";

import { Buildings2 } from "iconsax-reactjs";

import { WmDashboard } from "../../api/types/wm";
import { EmptyState } from "../shared/empty-state";

interface Props {
  data?: WmDashboard["warehouseCapacityUtilization"];
  loading?: boolean;
}

const CARD =
  "relative h-full overflow-hidden bg-white rounded-2xl border border-gray-100 ring-1 ring-inset ring-black/[0.03] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_30px_-18px_rgba(16,24,40,0.16)] p-6";

export const WarehouseCapacity = ({ data, loading }: Props) => {
  const rows = data ?? [];

  return (
    <div className={CARD}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-black/[0.06] to-transparent"
      />
      <div className="flex items-center gap-3 mb-5">
        <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#7A4CFF] to-[#B692FF] shadow-[0_8px_18px_-8px_rgba(122,76,255,0.6)] ring-1 ring-inset ring-white/30">
          <Buildings2 size={18} color="#fff" variant="Bold" />
        </span>
        <div className="flex flex-col">
          <h3 className="text-sm font-semibold text-[#101828]">
            Warehouse capacity &amp; utilization
          </h3>
          <p className="text-xs text-[#667085]">
            Utilization across your warehouses
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-3.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-8 rounded-lg bg-gray-50 animate-pulse" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          compact
          title="No warehouses assigned"
          description="Capacity shows once warehouses are assigned to you."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {rows.map((w, i) => {
            const cap = w.capacityMt ?? 0;
            const used = w.utilizedMt ?? 0;
            const pct = cap > 0 ? Math.min(100, (used / cap) * 100) : 0;
            const rounded = Math.round(pct);
            const tone =
              pct >= 90
                ? {
                    grad: "from-[#F04438] to-[#FB6C5F]",
                    pill: "bg-[#FEF3F2] text-[#B42318]",
                  }
                : pct >= 70
                ? {
                    grad: "from-[#F79009] to-[#FDB022]",
                    pill: "bg-[#FFFAEB] text-[#B54708]",
                  }
                : {
                    grad: "from-[#3850d9] to-[#7a4cff]",
                    pill: "bg-[#EEF2FF] text-[#3538CD]",
                  };
            return (
              <div key={w.id ?? i} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-[#344054] truncate">
                    {w.name ?? "—"}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`inline-flex rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${tone.pill}`}
                    >
                      {rounded}%
                    </span>
                    <span className="font-semibold text-[#101828] tabular-nums">
                      {used.toLocaleString()}/{cap.toLocaleString()} MT
                    </span>
                  </div>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#F2F4F7] overflow-hidden">
                  <div
                    className={`h-2.5 rounded-full bg-gradient-to-r ${tone.grad}`}
                    style={{ width: `${Math.max(pct, 2)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
