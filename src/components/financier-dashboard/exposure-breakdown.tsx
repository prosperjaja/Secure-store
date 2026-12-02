"use client";

import { useRouter } from "next/navigation";
import { Skeleton } from "@mantine/core";
import { ArrowRight } from "iconsax-reactjs";

import { FinancierDashboardSummary } from "../../api/types/collateral";
import { formatQtyUnit } from "../../lib/format";
import { Card } from "../ui/page";
import { formatNaira } from "./money";

type ExposureBreakdownProps = {
  summary?: FinancierDashboardSummary;
  loading?: boolean;
};

/** Where the exposure sits: liened value split by commodity and warehouse. */
export const ExposureBreakdown = ({
  summary,
  loading,
}: ExposureBreakdownProps) => {
  const router = useRouter();

  const commodities = summary?.byCommodity ?? [];
  const warehouses = summary?.byWarehouse ?? [];
  // Name the organisation only when the exposure spans more than one:
  // two of them can each have a "Maize" or a "Kano Central".
  const multiOrg =
    new Set(
      [...commodities, ...warehouses]
        .map((r) => r.tenantId)
        .filter(Boolean)
    ).size > 1;

  const maxCommodity = Math.max(
    1,
    ...commodities.map((c) => Number(c.value) || 0),
  );

  return (
    <Card
      title="Exposure by commodity"
      description="What your liened collateral is worth at today's prices."
      className="h-full"
      bodyClassName="flex flex-col gap-5"
    >
      {loading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <Skeleton height={10} width="55%" radius="xl" />
              <Skeleton height={6} radius="xl" />
            </div>
          ))}
        </div>
      ) : commodities.length === 0 ? (
        <p className="text-sm text-gray-500">
          Accept a pledge to see your exposure split.
        </p>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {commodities.map((c, i) => {
            const share = (Number(c.value) || 0) / maxCommodity;
            return (
              // Rows are per commodity per organisation; names can repeat,
              // so never key by name.
              <li
                key={c.commodityId ?? `${i}-${c.commodity}`}
                className="flex flex-col gap-1.5"
              >
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate text-gray-700">
                    <span className="font-medium text-gray-900">
                      {c.commodity}
                    </span>
                    <span className="text-gray-500">
                      {" "}
                      · {formatQtyUnit(c.quantity, c.unit)}
                      {multiOrg && c.tenantName ? ` · ${c.tenantName}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 font-medium text-gray-900 tabular-nums">
                    {formatNaira(c.value)}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-brand-600"
                    style={{ width: `${Math.max(share * 100, 4)}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-col gap-2 border-t border-gray-100 pt-5">
        <h3 className="text-sm font-semibold text-gray-900">By warehouse</h3>
        {loading ? (
          <div className="flex flex-col gap-2">
            <Skeleton height={12} radius="xl" />
            <Skeleton height={12} width="70%" radius="xl" />
          </div>
        ) : warehouses.length === 0 ? (
          <button
            type="button"
            onClick={() => router.push("/warehouse-management")}
            className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-gray-300 px-3.5 py-3 text-left text-sm text-gray-600 transition-colors hover:border-brand-400 hover:text-brand-700"
          >
            Onboard a warehouse to start building coverage
            <ArrowRight size={14} color="currentColor" />
          </button>
        ) : (
          <ul className="flex flex-col divide-y divide-gray-100">
            {warehouses.map((w) => (
              <li
                key={w.warehouseId}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <span className="min-w-0 truncate text-gray-700">
                  {w.name}
                  {multiOrg && w.tenantName && (
                    <span className="text-gray-500"> · {w.tenantName}</span>
                  )}
                </span>
                <span className="shrink-0 font-medium text-gray-900 tabular-nums">
                  {formatNaira(w.lienedValue)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
};
