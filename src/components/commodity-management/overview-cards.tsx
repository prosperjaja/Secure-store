"use client";

import { HoverCard } from "@mantine/core";
import { Box, BoxRemove, Weight } from "iconsax-reactjs";

import { WmCommodityStats, WmUnitQty } from "@/src/api/types/wm";
import { StatCard, StatGrid, trendOf } from "../ui/stat-card";
import { brand } from "../ui/tokens";
import { formatDelta, formatQty, formatUnit } from "@/src/lib/format";

interface Props {
  stats?: WmCommodityStats;
  loading?: boolean;
}

const nonZero = (rows?: WmUnitQty[]) =>
  (rows ?? []).filter((u) => typeof u.quantity === "number" && u.quantity > 0);

/**
 * Warehouse-floor KPIs: stored volume (per unit, with a per-commodity
 * breakdown on hover), deposits and withdrawal requests over 2 months.
 */
export const CommodityOverviewCards = ({ stats, loading }: Props) => {
  const volume = stats?.totalVolume;
  const byUnit = nonZero(
    volume?.byUnit?.length
      ? volume.byUnit
      : typeof stats?.totalVolumeMt === "number"
        ? [{ unit: "METRIC_TON", quantity: stats.totalVolumeMt }]
        : []
  );
  const [primary, ...otherUnits] = byUnit;
  const primaryDelta = volume?.deltaByUnit?.find(
    (d) => d.unit === primary?.unit
  )?.quantity;
  const byCommodity = volume?.byCommodity ?? [];

  const deposits = stats?.totalDeposits;
  const withdrawals = stats?.totalWithdrawals;

  const volumeCard = (
    <StatCard
      label="Stored volume"
      icon={<Weight size={16} color={brand[700]} />}
      value={primary ? formatQty(primary.quantity) : "0"}
      unit={primary ? formatUnit(primary.unit) : undefined}
      delta={primary ? formatDelta(primaryDelta, primary.unit) : undefined}
      trend={trendOf(primaryDelta)}
      caption={
        otherUnits.length
          ? `plus ${otherUnits
              .map((u) => `${formatQty(u.quantity)} ${formatUnit(u.unit)}`)
              .join(" · ")}`
          : "added in the last 2 months"
      }
      loading={loading}
      className={byCommodity.length ? "cursor-help" : undefined}
    />
  );

  return (
    <StatGrid columns={3}>
      {byCommodity.length > 0 && !loading ? (
        <HoverCard position="bottom-start" shadow="md" withinPortal>
          <HoverCard.Target>
            <div>{volumeCard}</div>
          </HoverCard.Target>
          <HoverCard.Dropdown className="!p-3">
            <p className="mb-2 text-xs font-medium text-gray-500">
              By commodity
            </p>
            <ul className="flex min-w-52 flex-col gap-1.5">
              {byCommodity.map((c) => (
                <li
                  key={`${c.commodityId ?? c.name}-${c.unit}`}
                  className="flex items-center justify-between gap-6 text-sm"
                >
                  <span className="text-gray-700">{c.name ?? "—"}</span>
                  <span className="font-medium text-gray-900 tabular-nums">
                    {formatQty(c.quantity)} {formatUnit(c.unit)}
                  </span>
                </li>
              ))}
            </ul>
          </HoverCard.Dropdown>
        </HoverCard>
      ) : (
        volumeCard
      )}

      <StatCard
        label="Deposits"
        icon={<Box size={16} color={brand[700]} />}
        value={formatQty(deposits?.value ?? stats?.totalDeposit ?? 0)}
        delta={formatDelta(deposits?.deltaLast2Months)}
        trend={trendOf(deposits?.deltaLast2Months)}
        caption="in the last 2 months"
        loading={loading}
      />

      <StatCard
        label="Withdrawal requests"
        icon={<BoxRemove size={16} color={brand[700]} />}
        value={formatQty(withdrawals?.value ?? stats?.totalWithdrawal ?? 0)}
        delta={formatDelta(withdrawals?.deltaLast2Months)}
        trend="flat"
        caption="in the last 2 months"
        loading={loading}
      />
    </StatGrid>
  );
};
