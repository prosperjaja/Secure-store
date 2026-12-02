"use client";

import { useMemo } from "react";
import clsx from "clsx";
import { Skeleton } from "@mantine/core";
import { ArrowRight2, Buildings2 } from "iconsax-reactjs";
import { useRouter } from "next/navigation";

import { useTenantAdminDashboard } from "../../hooks/dashboard/use-tenant-admin-dashboard";
import { formatQty } from "../../lib/format";
import { ChartEmpty } from "../shared/analytics-ui";
import { Button } from "../ui/mantine/button";
import { Card } from "../ui/page";
import { brand, gray } from "../ui/tokens";

/** Fill tone: calm under 60%, heads-up to 85%, at risk beyond. */
const tone = (pct: number) =>
  pct >= 85
    ? { bar: "bg-danger-500", text: "text-danger-700" }
    : pct >= 60
      ? { bar: "bg-warning-500", text: "text-warning-700" }
      : { bar: "bg-brand-600", text: "text-gray-700" };

/** Per-warehouse utilisation bars from `warehouseCapacityUtilization`. */
export const WarehouseCapacityCard = () => {
  const router = useRouter();
  const dashboard = useTenantAdminDashboard();

  const rows = useMemo(() => {
    const raw = dashboard.data?.warehouseCapacityUtilization ?? [];
    return raw.map((w) => {
      const cap = typeof w.capacityMt === "number" ? w.capacityMt : 0;
      const used = typeof w.utilizedMt === "number" ? w.utilizedMt : 0;
      const pct = cap > 0 ? Math.min(100, Math.round((used / cap) * 100)) : 0;
      return {
        id: w.id ?? w.name ?? "",
        name: w.name ?? "Warehouse",
        capacityMt: cap,
        utilizedMt: used,
        pct,
      };
    });
  }, [dashboard.data?.warehouseCapacityUtilization]);

  return (
    <Card
      title="Warehouse capacity"
      description="How full each warehouse is right now"
      actions={
        <Button
          variant="subtle"
          size="sm"
          onClick={() => router.push("/warehouse-management")}
          rightSection={<ArrowRight2 size={14} color={gray[500]} />}
        >
          Manage
        </Button>
      }
      className="h-full"
    >
      {dashboard.isLoading ? (
        <div className="flex flex-col gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} height={40} radius="md" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <ChartEmpty
          height={200}
          icon={<Buildings2 size={20} color={brand[700]} />}
          title="No warehouses yet"
          description="Once your warehouses are set up, their utilisation appears here."
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {rows.map((w) => {
            const t = tone(w.pct);
            return (
              <li key={w.id} className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate font-medium text-gray-900">
                    {w.name}
                  </span>
                  <span
                    className={clsx("shrink-0 font-medium tabular-nums", t.text)}
                  >
                    {w.pct}%
                  </span>
                </div>
                <div
                  className="h-2 overflow-hidden rounded-full bg-gray-100"
                  role="meter"
                  aria-label={`${w.name} utilisation`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={w.pct}
                >
                  <div
                    className={clsx("h-full rounded-full", t.bar)}
                    style={{ width: `${w.pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-3 text-xs text-gray-500 tabular-nums">
                  <span>
                    {formatQty(w.utilizedMt)} of {formatQty(w.capacityMt)} MT
                  </span>
                  <span>
                    {formatQty(Math.max(0, w.capacityMt - w.utilizedMt))} MT
                    free
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
};
