"use client";

import { Box, BoxRemove, Convertshape2, Bank, Activity } from "iconsax-reactjs";

import { WmDashboard } from "../../api/types/wm";
import { EmptyState } from "../shared/empty-state";

interface Props {
  data?: WmDashboard["recentActivities"];
  loading?: boolean;
}

const CARD =
  "relative h-full overflow-hidden bg-white rounded-2xl border border-gray-100 ring-1 ring-inset ring-black/[0.03] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_30px_-18px_rgba(16,24,40,0.16)] p-6";

const TYPE_META: Record<
  string,
  { icon: typeof Box; color: string; bg: string }
> = {
  DEPOSIT: { icon: Box, color: "#067647", bg: "bg-[#ECFDF3]" },
  WITHDRAWAL: { icon: BoxRemove, color: "#B54708", bg: "bg-[#FFFAEB]" },
  TRADE: { icon: Convertshape2, color: "#5925DC", bg: "bg-[#F4F3FF]" },
  LOAN: { icon: Bank, color: "#3850d9", bg: "bg-[#EEF2FF]" },
};

const STATUS_CLR: Record<string, string> = {
  active: "text-[#067647] bg-[#ECFDF3] ring-[#067647]/15",
  completed: "text-[#067647] bg-[#ECFDF3] ring-[#067647]/15",
  approved: "text-[#067647] bg-[#ECFDF3] ring-[#067647]/15",
  pending: "text-[#B54708] bg-[#FFFAEB] ring-[#B54708]/15",
  rejected: "text-[#B42318] bg-[#FEF3F2] ring-[#B42318]/15",
  cancelled: "text-[#B42318] bg-[#FEF3F2] ring-[#B42318]/15",
};

const pretty = (s?: string) =>
  s
    ? s
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/^\w/, (c) => c.toUpperCase())
    : "—";

const fmtDate = (v?: string) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString();
};

export const RecentActivities = ({ data, loading }: Props) => {
  const rows = (data ?? []).slice(0, 6);

  return (
    <div className={CARD}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-black/[0.06] to-transparent"
      />
      <div className="flex items-center gap-3 mb-5">
        <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#12B76A] to-[#3CCB7F] shadow-[0_8px_18px_-8px_rgba(18,183,106,0.6)] ring-1 ring-inset ring-white/30">
          <Activity size={18} color="#fff" variant="Bold" />
        </span>
        <div className="flex flex-col">
          <h3 className="text-sm font-semibold text-[#101828]">
            Recent activities
          </h3>
          <p className="text-xs text-[#667085]">Latest movements</p>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl bg-gray-50 animate-pulse" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          compact
          title="No recent activity"
          description="Deposits, withdrawals and trades will show here."
        />
      ) : (
        <div className="flex flex-col">
          {rows.map((a, i) => {
            const meta =
              TYPE_META[(a.type ?? "").toUpperCase()] ?? TYPE_META.DEPOSIT;
            const Icon = meta.icon;
            return (
              <div
                key={a.id ?? i}
                className="group flex items-center gap-3 py-2.5 px-2 -mx-2 rounded-xl hover:bg-[#F9FAFB] transition-colors border-b border-gray-50 last:border-0"
              >
                <span
                  className={`shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-xl ${meta.bg} ring-1 ring-inset ring-white/60 group-hover:scale-105 transition-transform`}
                >
                  <Icon size={18} color={meta.color} variant="Bold" />
                </span>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-sm font-semibold text-[#101828] truncate">
                    {pretty(a.type)} · {a.commodity ?? "—"}
                  </span>
                  <span className="text-xs text-[#667085] truncate">
                    {a.clientName ?? "—"}
                    {a.quantity != null ? ` · ${a.quantity}` : ""} ·{" "}
                    {fmtDate(a.date)}
                  </span>
                </div>
                <span
                  className={`shrink-0 inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ring-1 ring-inset ${
                    STATUS_CLR[(a.status ?? "").toLowerCase()] ??
                    "text-[#475467] bg-[#F9FAFB] ring-[#475467]/15"
                  }`}
                >
                  {pretty(a.status)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
