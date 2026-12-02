"use client";

import clsx from "clsx";

import { WmDashboard } from "../../api/types/wm";
import { EmptyState } from "../shared/empty-state";
import { Card } from "../ui/page";
import { formatQty } from "../../lib/format";

interface Props {
  data?: WmDashboard["warehouseCapacityUtilization"];
  loading?: boolean;
}

export const WarehouseCapacity = ({ data, loading }: Props) => {
  const rows = data ?? [];

  return (
    <Card
      title="Warehouse capacity"
      description="Utilisation across your warehouses"
      className="h-full"
    >
      {loading ? (
        <div className="flex flex-col gap-3.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-8 animate-pulse rounded-lg bg-gray-50" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          compact
          title="No warehouses assigned"
          description="Capacity shows once warehouses are assigned to you."
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {rows.map((w, i) => {
            const cap = w.capacityMt ?? 0;
            const used = w.utilizedMt ?? 0;
            const pct = cap > 0 ? Math.min(100, (used / cap) * 100) : 0;
            const level = pct >= 90 ? "danger" : pct >= 70 ? "warning" : "ok";
            return (
              <li key={w.id ?? i} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate text-gray-700">
                    {w.name ?? "—"}
                  </span>
                  <span className="flex shrink-0 items-center gap-2 tabular-nums">
                    <span
                      className={clsx(
                        "rounded-md px-1.5 py-0.5 text-xs font-medium",
                        level === "danger" && "bg-danger-50 text-danger-700",
                        level === "warning" && "bg-warning-50 text-warning-700",
                        level === "ok" && "bg-gray-100 text-gray-600"
                      )}
                    >
                      {Math.round(pct)}%
                    </span>
                    <span className="font-medium text-gray-900">
                      {formatQty(used)}
                      <span className="text-gray-400">
                        {" "}
                        / {formatQty(cap)} MT
                      </span>
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={clsx(
                      "h-2 rounded-full",
                      level === "danger" && "bg-danger-500",
                      level === "warning" && "bg-warning-500",
                      level === "ok" && "bg-brand-600"
                    )}
                    style={{ width: `${Math.max(pct, 2)}%` }}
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
