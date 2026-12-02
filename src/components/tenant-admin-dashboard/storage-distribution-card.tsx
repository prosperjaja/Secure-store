"use client";

import { useMemo } from "react";
import { Skeleton } from "@mantine/core";
import { Box1 } from "iconsax-reactjs";

import { useTenantAdminDashboard } from "../../hooks/dashboard/use-tenant-admin-dashboard";
import { formatQty, formatUnit } from "../../lib/format";
import { ChartEmpty } from "../shared/analytics-ui";
import { Card } from "../ui/page";
import { brand, sequential } from "../ui/tokens";

const TOP_N = 5;

/**
 * Top commodities by stored quantity (`storageDistribution`, legacy
 * `volumeMt` as fallback). Anything past the top 5 folds into "Others".
 * Bars share one hue — it's a ranking, not a set of categories.
 */
export const StorageDistributionCard = () => {
  const dashboard = useTenantAdminDashboard();

  const rows = useMemo(() => {
    const raw = dashboard.data?.storageDistribution ?? [];
    const byCommodity = new Map<
      string,
      { name: string; unit: string; quantity: number }
    >();
    for (const row of raw) {
      const name = row.commodity ?? "—";
      const unit = row.unit ?? "METRIC_TON";
      const quantity =
        typeof row.quantity === "number"
          ? row.quantity
          : typeof row.volumeMt === "number"
            ? row.volumeMt
            : 0;
      const existing = byCommodity.get(name);
      if (existing) existing.quantity += quantity;
      else byCommodity.set(name, { name, unit, quantity });
    }
    return Array.from(byCommodity.values())
      .sort((a, b) => b.quantity - a.quantity)
      .filter((r) => r.quantity > 0);
  }, [dashboard.data?.storageDistribution]);

  const displayed = useMemo(() => {
    if (rows.length <= TOP_N) return rows;
    const top = rows.slice(0, TOP_N);
    const rest = rows.slice(TOP_N);
    const otherQty = rest.reduce((acc, r) => acc + r.quantity, 0);
    return [
      ...top,
      {
        name: `Others (${rest.length})`,
        unit: top[0]?.unit ?? "",
        quantity: otherQty,
      },
    ];
  }, [rows]);

  const max = displayed[0]?.quantity ?? 0;

  return (
    <Card
      title="Storage distribution"
      description={`Top ${TOP_N} commodities by stored quantity`}
      className="h-full"
    >
      {dashboard.isLoading ? (
        <div className="flex flex-col gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} height={28} radius="md" />
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <ChartEmpty
          height={200}
          icon={<Box1 size={20} color={brand[700]} />}
          title="Nothing in storage yet"
          description="Once deposits are recorded, the split by commodity appears here."
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {displayed.map((r) => {
            const pct = max > 0 ? Math.max(2, (r.quantity / max) * 100) : 0;
            return (
              <li key={r.name} className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate font-medium text-gray-900">
                    {r.name}
                  </span>
                  <span className="shrink-0 tabular-nums text-gray-700">
                    {formatQty(r.quantity)}{" "}
                    <span className="text-gray-500">{formatUnit(r.unit)}</span>
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: sequential[3] }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
};
