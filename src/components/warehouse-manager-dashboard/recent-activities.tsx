"use client";

import { Bank, Box, BoxRemove, Convertshape2 } from "iconsax-reactjs";

import { WmDashboard } from "../../api/types/wm";
import { EmptyState } from "../shared/empty-state";
import { Card } from "../ui/page";
import { StatusBadge } from "../ui/status-badge";
import { brand } from "../ui/tokens";
import { formatDate, formatQty } from "../../lib/format";

interface Props {
  data?: WmDashboard["recentActivities"];
  loading?: boolean;
}

const TYPE_ICON: Record<string, typeof Box> = {
  DEPOSIT: Box,
  WITHDRAWAL: BoxRemove,
  TRADE: Convertshape2,
  LOAN: Bank,
};

const pretty = (s?: string) =>
  s
    ? s
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/^\w/, (c) => c.toUpperCase())
    : "—";

export const RecentActivities = ({ data, loading }: Props) => {
  const rows = (data ?? []).slice(0, 6);

  return (
    <Card
      title="Recent activity"
      description="Latest movements at your warehouses"
      className="h-full"
    >
      {loading ? (
        <div className="flex flex-col gap-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-50" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          compact
          title="No recent activity"
          description="Deposits, withdrawals and trades will show here."
        />
      ) : (
        <ul className="-my-2.5 flex flex-col divide-y divide-gray-100">
          {rows.map((a, i) => {
            const Icon = TYPE_ICON[(a.type ?? "").toUpperCase()] ?? Box;
            return (
              <li key={a.id ?? i} className="flex items-center gap-3 py-2.5">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50">
                  <Icon size={16} color={brand[700]} />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium text-gray-900">
                    {pretty(a.type)} · {a.commodity ?? "—"}
                  </span>
                  <span className="truncate text-xs text-gray-500">
                    {a.clientName ?? "—"}
                    {a.quantity != null ? ` · ${formatQty(a.quantity)}` : ""} ·{" "}
                    {formatDate(a.date)}
                  </span>
                </div>
                <StatusBadge status={a.status} className="shrink-0" />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
};
