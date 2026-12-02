"use client";

import { useState } from "react";
import { Chart2 } from "iconsax-reactjs";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useNetworkTrend } from "@/src/hooks/admin-global/use-platform";
import {
  AXIS_INK,
  ChartCard,
  ChartEmpty,
  ChartLegend,
  ChartSkeleton,
  GRID_INK,
  SERIES,
  TooltipCard,
} from "../shared/analytics-ui";
import { PillTabs } from "../shared/collateral-ui";
import { Button } from "../ui/mantine/button";
import { gray } from "../ui/tokens";

type Range = "7" | "30" | "90";

const SERIES_DEFS = [
  { key: "receiptsIssued", label: "Receipts issued", color: SERIES[0] },
  { key: "pledgesCreated", label: "Pledges created", color: SERIES[1] },
  { key: "liensPlaced", label: "Liens placed", color: SERIES[2] },
] as const;

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/**
 * Platform throughput over time. Three counts on one shared axis — never a
 * second y-scale.
 */
export const NetworkTrendChart = () => {
  const [range, setRange] = useState<Range>("30");
  const query = useNetworkTrend(Number(range));
  const data = query.data ?? [];

  return (
    <ChartCard
      title="Platform activity"
      subtitle="Receipts, pledges and liens across every institution."
      className="h-full"
      action={
        <PillTabs
          layoutId="ga-trend-range"
          tabs={[
            { key: "7" as Range, label: "7d" },
            { key: "30" as Range, label: "30d" },
            { key: "90" as Range, label: "90d" },
          ]}
          active={range}
          onChange={setRange}
        />
      }
      legend={<ChartLegend items={SERIES_DEFS.map((s) => ({ ...s }))} />}
    >
      {query.isLoading ? (
        <ChartSkeleton height={260} bars={14} />
      ) : data.every(
          (d) =>
            !d.receiptsIssued && !d.pledgesCreated && !d.liensPlaced,
        ) ? (
        <ChartEmpty
          icon={<Chart2 size={18} color={gray[500]} />}
          title="No activity in this window"
          description={`Nothing was issued, pledged or liened in the last ${range} days. Try a wider range.`}
          action={
            range !== "90" ? (
              <Button
                variant="default"
                size="sm"
                onClick={() => setRange("90")}
              >
                View last 90 days
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 4, right: 8, bottom: 0, left: -18 }}
            >
              <defs>
                {SERIES_DEFS.map((s) => (
                  <linearGradient
                    key={s.key}
                    id={`ga-trend-${s.key}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor={s.color} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={s.color} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid
                stroke={GRID_INK}
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                tickFormatter={shortDate}
                tick={{ fill: AXIS_INK, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={28}
              />
              <YAxis
                tick={{ fill: AXIS_INK, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={44}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ stroke: gray[300], strokeWidth: 1 }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <TooltipCard
                      title={
                        typeof label === "string" ? shortDate(label) : undefined
                      }
                      rows={payload.map((p) => ({
                        label:
                          SERIES_DEFS.find((s) => s.key === p.dataKey)?.label ??
                          String(p.dataKey),
                        value: String(p.value ?? 0),
                        color: p.color,
                      }))}
                    />
                  );
                }}
              />
              {SERIES_DEFS.map((s) => (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  stroke={s.color}
                  strokeWidth={2}
                  fill={`url(#ga-trend-${s.key})`}
                  dot={false}
                  activeDot={{
                    r: 4,
                    strokeWidth: 2,
                    stroke: "#fff",
                    fill: s.color,
                  }}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
};
