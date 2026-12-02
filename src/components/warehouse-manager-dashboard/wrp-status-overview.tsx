"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { WmDashboard } from "../../api/types/wm";
import { EmptyState } from "../shared/empty-state";
import { Card } from "../ui/page";
import { chartPalette, gray } from "../ui/tokens";

interface Props {
  data?: WmDashboard["receiptStatusOverview"];
  loading?: boolean;
}

const ROWS = [
  { key: "active" as const, label: "Active", color: chartPalette[0] },
  { key: "liened" as const, label: "Under lien", color: chartPalette[4] },
  { key: "cancelled" as const, label: "Cancelled", color: gray[400] },
];

export const WRPStatusOverview = ({ data, loading }: Props) => {
  const total =
    (data?.active ?? 0) + (data?.liened ?? 0) + (data?.cancelled ?? 0);

  const pieData = ROWS.map((r) => ({
    name: r.label,
    value: data?.[r.key] ?? 0,
    color: r.color,
  })).filter((d) => d.value > 0);

  return (
    <Card
      title="Receipt status"
      description="Warehouse receipts by current state"
      className="flex h-full flex-col"
      bodyClassName="flex flex-1 flex-col"
    >
      {loading ? (
        <div className="min-h-[220px] flex-1 animate-pulse rounded-lg bg-gray-50" />
      ) : total === 0 ? (
        <div className="flex flex-1 items-center justify-center">
          <EmptyState
            compact
            title="No receipts yet"
            description="Receipt statuses will summarise here."
          />
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-5">
          <div className="relative min-h-[200px] flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="66%"
                  outerRadius="90%"
                  paddingAngle={pieData.length > 1 ? 2 : 0}
                  stroke="#fff"
                  strokeWidth={2}
                  startAngle={90}
                  endAngle={-270}
                >
                  {pieData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: `1px solid ${gray[200]}`,
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold tracking-tight text-gray-900 tabular-nums">
                {total.toLocaleString()}
              </span>
              <span className="text-xs text-gray-500">receipts</span>
            </div>
          </div>

          <ul className="flex flex-col gap-2.5">
            {ROWS.map((r) => {
              const v = data?.[r.key] ?? 0;
              const pct = total ? Math.round((v / total) * 100) : 0;
              return (
                <li
                  key={r.key}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="flex items-center gap-2 text-gray-600">
                    <span
                      aria-hidden
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: r.color }}
                    />
                    {r.label}
                  </span>
                  <span className="flex items-center gap-3 tabular-nums">
                    <span className="text-xs text-gray-400">{pct}%</span>
                    <span className="w-8 text-right font-medium text-gray-900">
                      {v.toLocaleString()}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
};
