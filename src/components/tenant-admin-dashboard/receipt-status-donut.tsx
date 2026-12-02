"use client";

import { useMemo } from "react";
import { Skeleton } from "@mantine/core";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { ArrowRight2, DocumentText } from "iconsax-reactjs";
import { useRouter } from "next/navigation";

import { useTenantAdminDashboard } from "../../hooks/dashboard/use-tenant-admin-dashboard";
import { ChartEmpty } from "../shared/analytics-ui";
import { Card } from "../ui/page";
import { brand, chartPalette, gray } from "../ui/tokens";

type StatusKey = "active" | "liened" | "cancelled";

/** Colours follow the status badge tones: usable, financed, inert. */
const ROWS: { key: StatusKey; label: string; color: string; tab: string }[] =
  [
    { key: "active", label: "Active", color: chartPalette[0], tab: "active" },
    { key: "liened", label: "Liened", color: chartPalette[4], tab: "liened" },
    {
      key: "cancelled",
      label: "Cancelled",
      color: gray[400],
      tab: "cancelled",
    },
  ];

/**
 * Receipt split from `receiptStatusOverview`. Each legend row opens
 * Receipt management on the matching tab.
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
    <Card
      title="Receipt status"
      description="Select a status to open those receipts"
      className="h-full"
    >
      {dashboard.isLoading ? (
        <Skeleton height={220} radius="md" />
      ) : total === 0 ? (
        <ChartEmpty
          height={200}
          icon={<DocumentText size={20} color={brand[700]} />}
          title="No receipts yet"
          description="Receipt statuses will summarise here."
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="relative h-[160px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="70%"
                  outerRadius="95%"
                  paddingAngle={pieData.length > 1 ? 2 : 0}
                  stroke="none"
                  startAngle={90}
                  endAngle={-270}
                  isAnimationActive={false}
                >
                  {pieData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold leading-none tracking-tight text-gray-900 tabular-nums">
                {total.toLocaleString()}
              </span>
              <span className="mt-1 text-xs text-gray-500">receipts</span>
            </div>
          </div>

          <ul className="flex flex-col">
            {ROWS.map((r) => {
              const value = data?.[r.key] ?? 0;
              const pct = total > 0 ? Math.round((value / total) * 100) : 0;
              return (
                <li key={r.key}>
                  <button
                    type="button"
                    onClick={() => goToReceipts(r.tab)}
                    disabled={value === 0}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-gray-50 disabled:cursor-default disabled:hover:bg-transparent"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: r.color }}
                      />
                      <span className="text-gray-700">{r.label}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-3 tabular-nums">
                      <span className="text-xs text-gray-500">{pct}%</span>
                      <span className="font-medium text-gray-900">
                        {value.toLocaleString()}
                      </span>
                      <ArrowRight2
                        size={12}
                        color={value > 0 ? gray[400] : "transparent"}
                      />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
};
