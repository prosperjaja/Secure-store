"use client";

import { useMemo, useState } from "react";
import { Skeleton } from "@mantine/core";
import { Box1 } from "iconsax-reactjs";

import { Segmented } from "./chart-filter";
import { useCommodityBreakdown } from "../../hooks/dashboard/use-commodity-breakdown";
import { CommodityBreakdownPeriod } from "../../api/types/dashboard";
import { EmptyState } from "../shared/empty-state";
import { Card } from "../ui/page";
import { CountUp } from "../ui/count-up";
import { chartPalette, gray } from "../ui/tokens";
import { formatQty, formatUnit } from "../../lib/format";

const periodOptions: { value: CommodityBreakdownPeriod; label: string }[] = [
  { value: "this_month", label: "This month" },
  { value: "this_year", label: "This year" },
];

/** Six named hues; anything past that folds into "N more". */
const MAX_ROWS = chartPalette.length;

const toNumber = (q?: number | string): number => {
  const n = typeof q === "number" ? q : Number(q);
  return Number.isFinite(n) ? n : 0;
};

type Row = {
  /** The commodity id where the backend sends one, else the name. */
  key: string;
  name: string;
  quantity: number;
  unit: string;
  /** Share within its own unit group — tonnes and bags never mix. */
  share: number;
  /** How many commodities share this unit (a lone one has no share). */
  groupSize: number;
  color: string;
};

/**
 * What the client has stored, by commodity. A ranked list with quantities
 * and shares reads better than a donut for a handful of items (and a lone
 * commodity isn't a "100%" ring). Shares are computed per unit, so tonnes
 * and bags are never added together.
 */
export const CommodityBreakdownChart = () => {
  const [period, setPeriod] = useState<CommodityBreakdownPeriod>("this_month");
  const { data, isLoading, isError } = useCommodityBreakdown(period);

  const { rows, totals, singleUnit } = useMemo(() => {
    const raw = (data ?? [])
      .map((item, i) => ({
        key: item.commodityId ?? `${item.name ?? item.commodityName ?? "—"}-${i}`,
        name: item.name ?? item.commodityName ?? "—",
        quantity: toNumber(item.quantity),
        unit: formatUnit(item.unit) || "",
        legacyShare: item.percentage,
      }))
      .filter((r) => r.quantity > 0 || (r.legacyShare ?? 0) > 0)
      .sort((a, b) => b.quantity - a.quantity);

    const unitTotals = new Map<string, number>();
    const unitCounts = new Map<string, number>();
    raw.forEach((r) => {
      unitTotals.set(r.unit, (unitTotals.get(r.unit) ?? 0) + r.quantity);
      unitCounts.set(r.unit, (unitCounts.get(r.unit) ?? 0) + 1);
    });

    const named = raw.slice(0, raw.length > MAX_ROWS ? MAX_ROWS - 1 : MAX_ROWS);
    const out: Row[] = named.map((r, i) => {
      const groupTotal = unitTotals.get(r.unit) ?? 0;
      return {
        key: r.key,
        name: r.name,
        quantity: r.quantity,
        unit: r.unit,
        share:
          r.legacyShare ?? (groupTotal > 0 ? (r.quantity / groupTotal) * 100 : 0),
        groupSize: unitCounts.get(r.unit) ?? 1,
        color: chartPalette[i],
      };
    });
    const rest = raw.slice(named.length);
    if (rest.length) {
      out.push({
        key: "more",
        name: `${rest.length} more`,
        quantity: rest.reduce((n, r) => n + r.quantity, 0),
        unit: new Set(rest.map((r) => r.unit)).size === 1 ? rest[0].unit : "",
        share: 0,
        groupSize: 0,
        color: gray[300],
      });
    }
    return {
      rows: out,
      totals: [...unitTotals.entries()],
      singleUnit: unitTotals.size === 1,
    };
  }, [data]);

  const isEmpty = !isLoading && !isError && rows.length === 0;
  const [lead] = rows;

  return (
    <Card
      title="Commodity breakdown"
      description="What you have in storage, by commodity"
      actions={
        <Segmented
          label="Period"
          options={periodOptions}
          value={period}
          onChange={setPeriod}
        />
      }
      bodyClassName="flex min-h-[260px] flex-col gap-5"
    >
      {isLoading ? (
        <>
          <Skeleton height={40} width="45%" radius="sm" />
          <Skeleton height={12} radius="xl" />
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} height={18} radius="sm" />
          ))}
        </>
      ) : isError ? (
        <EmptyState
          tone="error"
          title="Couldn't load this breakdown"
          description="Something went wrong loading your commodities. Try again in a moment."
        />
      ) : isEmpty ? (
        <EmptyState
          title="Nothing stored in this period"
          description="Once a deposit is recorded for this period, your commodities appear here."
        />
      ) : rows.length === 1 ? (
        /* One commodity: a focused summary instead of a full ring. */
        <div className="flex flex-1 flex-col justify-center gap-5">
          <div className="flex items-center gap-4">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-[0_8px_20px_-8px_rgba(23,112,90,0.6)]">
              <Box1 size={26} color="#fff" variant="Bold" />
            </span>
            <div>
              <p className="text-sm text-gray-500">All of your stock is</p>
              <p className="text-xl font-semibold tracking-tight text-gray-900">
                {lead.name}
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-gray-50 px-4 py-3">
            <p className="text-xs text-gray-500">Stored</p>
            <p className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-3xl font-semibold tracking-tight text-gray-900 tabular-nums">
                <CountUp value={formatQty(lead.quantity)} />
              </span>
              <span className="text-sm font-medium text-gray-500">
                {lead.unit || "units"}
              </span>
            </p>
          </div>
          <p className="text-sm text-gray-500">
            Deposit another commodity and its share will show here.
          </p>
        </div>
      ) : (
        <>
          {/* Headline total, grouped by unit */}
          <div>
            <p className="text-xs text-gray-500">In storage</p>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              {totals.map(([unit, qty], i) => (
                <span key={unit || i} className="flex items-baseline gap-1">
                  <span className="text-2xl font-semibold tracking-tight text-gray-900 tabular-nums">
                    <CountUp value={formatQty(qty)} />
                  </span>
                  <span className="text-sm font-medium text-gray-500">
                    {unit || "units"}
                  </span>
                </span>
              ))}
              <span className="text-sm text-gray-400">
                across {rows.length} commodities
              </span>
            </p>
          </div>

          {/* Composition bar — only meaningful when everything shares a unit */}
          {singleUnit && (
            <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full">
              {rows.map((r) => (
                <div
                  key={r.key}
                  className="h-full origin-left animate-[bar-grow_0.8s_cubic-bezier(0.22,1,0.36,1)_both] first:rounded-l-full last:rounded-r-full"
                  style={{ width: `${Math.max(r.share, 1)}%`, background: r.color }}
                  title={`${r.name} · ${r.share.toFixed(0)}%`}
                />
              ))}
            </div>
          )}

          <ol className="flex flex-col divide-y divide-gray-100">
            {rows.map((r, i) => (
              <li
                key={r.key}
                className="animate-fade-up flex items-center gap-3 py-2.5 first:pt-0"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: r.color }}
                />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-800">
                  {r.name}
                </span>
                <span className="text-sm tabular-nums text-gray-600">
                  {formatQty(r.quantity)}
                  {r.unit && <span className="text-gray-400"> {r.unit}</span>}
                </span>
                {r.share > 0 && (singleUnit || r.groupSize > 1) ? (
                  <span className="min-w-12 text-right text-sm font-semibold tabular-nums text-gray-900">
                    {r.share.toFixed(0)}%
                    {!singleUnit && r.unit && (
                      <span className="ml-1 text-xs font-normal text-gray-400">
                        of {r.unit}
                      </span>
                    )}
                  </span>
                ) : (
                  !singleUnit && <span className="min-w-12" />
                )}
              </li>
            ))}
          </ol>
        </>
      )}
    </Card>
  );
};
