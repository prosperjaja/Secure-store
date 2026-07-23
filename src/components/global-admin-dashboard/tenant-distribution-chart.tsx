"use client";

import { Buildings2 } from "iconsax-reactjs";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useTenantDistribution } from "@/src/hooks/admin-global/use-platform";
import {
  AXIS_INK,
  ChartCard,
  ChartEmpty,
  ChartSkeleton,
  GRID_INK,
  SEQUENTIAL,
  TooltipCard,
} from "../shared/analytics-ui";

const naira = (v: number) => {
  if (v >= 1_000_000_000) return `₦${(v / 1_000_000_000).toFixed(1)}B`;
  if (v >= 1_000_000) return `₦${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `₦${(v / 1_000).toFixed(0)}k`;
  return `₦${v}`;
};

const truncate = (s: string, n = 18) =>
  s.length > n ? `${s.slice(0, n - 1)}…` : s;

/**
 * Stored value by institution — a magnitude ranking, so a single-hue
 * sequential ramp (darker = larger), not categorical colour.
 */
export const TenantDistributionChart = () => {
  const query = useTenantDistribution();

  const data = (query.data ?? [])
    .map((t) => ({
      name: t.name,
      value: Number(t.storedValue ?? 0),
      liened: Number(t.lienedValue ?? 0),
      warehouses: t.warehouses,
      clients: t.clients,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const max = Math.max(...data.map((d) => d.value), 1);
  const shade = (v: number) => {
    const idx = Math.min(
      SEQUENTIAL.length - 1,
      Math.floor((v / max) * SEQUENTIAL.length),
    );
    return SEQUENTIAL[Math.max(0, idx)];
  };

  return (
    <ChartCard
      title="Stored value by institution"
      subtitle="Where commodity value sits across the network, today."
      className="h-full"
    >
      {query.isLoading ? (
        <ChartSkeleton height={260} orientation="horizontal" />
      ) : data.length === 0 || data.every((d) => d.value === 0) ? (
        <ChartEmpty
          icon={<Buildings2 size={19} color="#5925DC" variant="Bold" />}
          title="Nothing in storage yet"
          description="Once institutions start receipting commodities, their stored value ranks here."
        />
      ) : (
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 0, right: 16, bottom: 0, left: 8 }}
              barCategoryGap={10}
            >
              <CartesianGrid
                stroke={GRID_INK}
                strokeDasharray="3 3"
                horizontal={false}
              />
              <XAxis
                type="number"
                tickFormatter={(v) => naira(Number(v))}
                tick={{ fill: AXIS_INK, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                tickFormatter={(v) => truncate(String(v))}
                tick={{ fill: "#475467", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={120}
              />
              <Tooltip
                cursor={{ fill: "#F9FAFB" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload as (typeof data)[number];
                  return (
                    <TooltipCard
                      title={d.name}
                      rows={[
                        { label: "Stored value", value: naira(d.value) },
                        { label: "Under lien", value: naira(d.liened) },
                        { label: "Warehouses", value: String(d.warehouses) },
                        { label: "Clients", value: String(d.clients) },
                      ]}
                    />
                  );
                }}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={18}>
                {data.map((d) => (
                  <Cell key={d.name} fill={shade(d.value)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
};
