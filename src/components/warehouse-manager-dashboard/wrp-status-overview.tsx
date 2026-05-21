"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

import { WmDashboard } from "../../api/types/wm";
import { EmptyState } from "../shared/empty-state";

interface Props {
  data?: WmDashboard["receiptStatusOverview"];
  loading?: boolean;
}

const ROWS = [
  { key: "active" as const, label: "Active", color: "#12B76A" },
  { key: "liened" as const, label: "Liened", color: "#F79009" },
  { key: "cancelled" as const, label: "Cancelled", color: "#F04438" },
];

const CARD =
  "bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.06)] p-6 h-full flex flex-col";

export const WRPStatusOverview = ({ data, loading }: Props) => {
  const total =
    (data?.active ?? 0) + (data?.liened ?? 0) + (data?.cancelled ?? 0);

  const pieData = ROWS.map((r) => ({
    name: r.label,
    value: data?.[r.key] ?? 0,
    color: r.color,
  })).filter((d) => d.value > 0);

  return (
    <div className={CARD}>
      <h3 className="text-sm font-semibold text-[#101828] mb-1">
        Receipt status overview
      </h3>

      {loading ? (
        <div className="flex-1 rounded-xl bg-gray-50 animate-pulse min-h-[220px]" />
      ) : total === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <EmptyState
            compact
            title="No receipts yet"
            description="Receipt statuses will summarise here."
          />
        </div>
      ) : (
        <div className="flex-1 flex flex-col gap-4">
          {/* Donut */}
          <div className="relative flex-1 min-h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="64%"
                  outerRadius="88%"
                  paddingAngle={pieData.length > 1 ? 3 : 0}
                  stroke="none"
                  startAngle={90}
                  endAngle={-270}
                >
                  {pieData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold tracking-tight text-[#101828] tabular-nums">
                {total.toLocaleString()}
              </span>
              <span className="text-xs text-[#667085]">total receipts</span>
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-col gap-2.5">
            {ROWS.map((r) => {
              const v = data?.[r.key] ?? 0;
              const pct = total ? Math.round((v / total) * 100) : 0;
              return (
                <div
                  key={r.key}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="flex items-center gap-2 text-[#475467]">
                    <span
                      className="w-2.5 h-2.5 rounded-[4px]"
                      style={{ backgroundColor: r.color }}
                    />
                    {r.label}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="text-xs text-[#98A2B3] tabular-nums">
                      {pct}%
                    </span>
                    <span className="font-semibold text-[#101828] tabular-nums w-6 text-right">
                      {v.toLocaleString()}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
