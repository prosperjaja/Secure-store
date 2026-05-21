"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Chart2 } from "iconsax-reactjs";

import { WmDashboard } from "../../api/types/wm";
import { EmptyState } from "../shared/empty-state";

interface Props {
  data?: WmDashboard["commodityMovement"];
  loading?: boolean;
}

export const CommodityMovementChart = ({ data, loading }: Props) => {
  const rows = (data ?? []).map((r) => ({
    month: r.month ?? "—",
    deposits: r.deposits ?? 0,
    withdrawals: r.withdrawals ?? 0,
  }));

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.06)] p-6 h-full">
      <div className="flex items-center gap-3 mb-5">
        <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#3850d9] to-[#7a4cff] shadow-[0_8px_18px_-8px_rgba(56,80,217,0.6)] ring-1 ring-inset ring-white/30">
          <Chart2 size={18} color="#fff" variant="Bold" />
        </span>
        <div className="flex flex-col">
          <h3 className="text-sm font-semibold text-[#101828]">
            Commodity movement
          </h3>
          <p className="text-xs text-[#667085]">
            Deposits vs withdrawals over time
          </p>
        </div>
      </div>

      {loading ? (
        <div className="h-72 rounded-xl bg-gray-50 animate-pulse" />
      ) : rows.length === 0 ? (
        <EmptyState
          compact
          title="No movement yet"
          description="Deposits and withdrawals will chart here as they happen."
        />
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={rows}
              margin={{ top: 8, right: 12, bottom: 0, left: -8 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#EAECF0"
                vertical={false}
              />
              <XAxis
                dataKey="month"
                tick={{ fill: "#667085", fontSize: 12 }}
                axisLine={{ stroke: "#EAECF0" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#667085", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={44}
              />
              <Tooltip
                cursor={{ stroke: "#D0D5DD", strokeWidth: 1 }}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #EAECF0",
                  boxShadow: "0 12px 32px -12px rgba(16,24,40,0.18)",
                  fontSize: 12,
                }}
                labelStyle={{
                  color: "#101828",
                  fontWeight: 700,
                  marginBottom: 4,
                }}
                itemStyle={{ color: "#344054", fontWeight: 600 }}
              />
              <Legend
                iconType="circle"
                wrapperStyle={{ fontSize: 12, paddingTop: 10 }}
                formatter={(value) => (
                  <span className="text-[#344054] font-medium">{value}</span>
                )}
              />
              <Line
                type="monotone"
                name="Deposits"
                dataKey="deposits"
                stroke="#4F46E5"
                strokeWidth={3}
                dot={{ r: 3, fill: "#4F46E5" }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                name="Withdrawals"
                dataKey="withdrawals"
                stroke="#F79009"
                strokeWidth={3}
                dot={{ r: 3, fill: "#F79009" }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
