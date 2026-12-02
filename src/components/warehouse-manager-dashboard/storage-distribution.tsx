"use client";

import { WmDashboard } from "../../api/types/wm";
import { EmptyState } from "../shared/empty-state";
import { Card } from "../ui/page";
import { chartPalette, gray } from "../ui/tokens";
import { formatQty, formatUnit } from "../../lib/format";

interface Props {
  data?: WmDashboard["storageDistribution"];
  loading?: boolean;
}

export const StorageDistribution = ({ data, loading }: Props) => {
  // Tolerate the legacy `volumeMt` field while the backend rolls out the
  // new `{ unit, quantity }` pair.
  const rows = (data ?? []).map((r) => ({
    commodity: r.commodity ?? "—",
    unit: r.unit ?? (typeof r.volumeMt === "number" ? "METRIC_TON" : ""),
    quantity: r.quantity ?? r.volumeMt ?? 0,
  }));

  // Per-unit max so bar widths are honest within a unit family (you can't
  // compare 100 MT to 20 kg on the same scale).
  const maxByUnit = new Map<string, number>();
  rows.forEach((r) => {
    const cur = maxByUnit.get(r.unit) ?? 0;
    if (r.quantity > cur) maxByUnit.set(r.unit, r.quantity);
  });

  // % only makes sense when every row shares a single unit.
  const units = new Set(rows.map((r) => r.unit));
  const singleUnit = units.size === 1 && rows.length > 0;
  const totalSameUnit = singleUnit
    ? rows.reduce((s, r) => s + r.quantity, 0)
    : 0;

  return (
    <Card
      title="Storage distribution"
      description="Stored volume by commodity"
      className="h-full"
    >
      {loading ? (
        <div className="flex flex-col gap-3.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-8 animate-pulse rounded-lg bg-gray-50" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          compact
          title="Nothing stored yet"
          description="Commodity volumes will appear here."
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {rows.map((r, i) => {
            const max = Math.max(1, maxByUnit.get(r.unit) ?? 1);
            const widthPct = Math.max(4, (r.quantity / max) * 100);
            const sharePct = singleUnit
              ? Math.round((r.quantity / Math.max(1, totalSameUnit)) * 100)
              : null;
            // Fixed palette order; a 7th+ commodity falls back to neutral.
            const color = chartPalette[i] ?? gray[400];
            return (
              <li key={i} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-center gap-2 text-gray-700">
                    <span
                      aria-hidden
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="truncate">{r.commodity}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 tabular-nums">
                    {sharePct !== null && (
                      <span className="text-xs text-gray-400">
                        {sharePct}%
                      </span>
                    )}
                    <span className="font-medium text-gray-900">
                      {formatQty(r.quantity)} {formatUnit(r.unit)}
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-2 rounded-full"
                    style={{ width: `${widthPct}%`, backgroundColor: color }}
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
