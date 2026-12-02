"use client";

import { Buildings2 } from "iconsax-reactjs";

import { useTenantDistribution } from "@/src/hooks/admin-global/use-platform";
import {
  ChartCard,
  ChartEmpty,
  ChartSkeleton,
} from "../shared/analytics-ui";
import { gray } from "../ui/tokens";

const naira = (v: number) => {
  if (v >= 1_000_000_000) return `₦${(v / 1_000_000_000).toFixed(1)}B`;
  if (v >= 1_000_000) return `₦${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `₦${(v / 1_000).toFixed(0)}k`;
  return `₦${v.toLocaleString()}`;
};

const plural = (n: number, word: string) =>
  `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;

/**
 * Stored value by institution. A handful of categories ranked by
 * magnitude reads best as a bar list: full names, exact values and share,
 * with the liened portion shown inside each bar.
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

  const total = data.reduce((n, d) => n + d.value, 0);
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <ChartCard
      title="Stored value by institution"
      subtitle="Where commodity value sits across the network, today."
      className="h-full"
    >
      {query.isLoading ? (
        <ChartSkeleton height={260} orientation="horizontal" />
      ) : data.length === 0 || total === 0 ? (
        <ChartEmpty
          icon={<Buildings2 size={18} color={gray[500]} />}
          title="Nothing in storage yet"
          description="Once institutions start receipting commodities, their stored value ranks here."
        />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brand-600" />
              Stored value
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-financed-500" />
              Under lien
            </span>
          </div>
          <ol className="flex flex-col gap-4">
            {data.map((d, i) => {
              const share = total ? Math.round((d.value / total) * 100) : 0;
              const width = (d.value / max) * 100;
              const lienWidth = d.value ? (d.liened / d.value) * width : 0;
              return (
                <li
                  key={d.name}
                  className="animate-fade-up flex flex-col gap-1.5"
                  style={{ animationDelay: `${i * 60}ms` }}
                  title={`${d.name}: ${naira(d.value)} stored, ${naira(d.liened)} under lien · ${plural(d.warehouses, "warehouse")} · ${plural(d.clients, "client")}`}
                >
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-medium text-gray-800">
                      {d.name}
                    </span>
                    <span className="shrink-0 tabular-nums text-gray-900">
                      {naira(d.value)}
                      <span className="ml-2 text-xs text-gray-400">
                        {share}%
                      </span>
                    </span>
                  </div>
                  <div className="relative h-2 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-brand-600 transition-[width] duration-700 ease-out"
                      style={{ width: `${Math.max(width, d.value ? 1.5 : 0)}%` }}
                    />
                    {lienWidth > 0 && (
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-financed-500"
                        style={{ width: `${lienWidth}%` }}
                      />
                    )}
                  </div>
                  <p className="text-xs text-gray-500">
                    {plural(d.warehouses, "warehouse")} ·{" "}
                    {plural(d.clients, "client")}
                    {d.liened > 0 && ` · ${naira(d.liened)} under lien`}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </ChartCard>
  );
};
