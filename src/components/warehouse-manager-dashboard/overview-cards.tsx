"use client";

import { HoverCard } from "@mantine/core";
import { Box1, BoxAdd, Maximize, People } from "iconsax-reactjs";

import { WmDashboard, WmUnitQty } from "../../api/types/wm";
import { StatCard, StatGrid, trendOf } from "../ui/stat-card";
import { brand } from "../ui/tokens";
import { formatDelta, formatQty, formatUnit } from "../../lib/format";

interface Props {
  cards?: WmDashboard["cards"];
  loading?: boolean;
}

const nonZero = (rows?: WmUnitQty[]) =>
  (rows ?? []).filter((u) => typeof u.quantity === "number" && u.quantity > 0);

/**
 * WM home KPIs. The stored-volume card carries a per-unit breakdown (legacy
 * `totalCommodityMt` is read as a single METRIC_TON row) and a per-commodity
 * hover card.
 */
export const OverviewCards = ({ cards, loading }: Props) => {
  const totalCommodity = cards?.totalCommodity;
  const byUnit = nonZero(
    totalCommodity?.byUnit && totalCommodity.byUnit.length > 0
      ? totalCommodity.byUnit
      : typeof cards?.totalCommodityMt?.value === "number"
        ? [{ unit: "METRIC_TON", quantity: cards.totalCommodityMt.value }]
        : []
  );
  const deltaByUnit: WmUnitQty[] =
    totalCommodity?.deltaByUnit ??
    (typeof cards?.totalCommodityMt?.deltaLast2Months === "number"
      ? [
          {
            unit: "METRIC_TON",
            quantity: cards.totalCommodityMt.deltaLast2Months,
          },
        ]
      : []);
  const [primary, ...otherUnits] = byUnit;
  const primaryDelta = deltaByUnit.find((d) => d.unit === primary?.unit)
    ?.quantity;
  const byCommodity = totalCommodity?.byCommodity ?? [];

  const volumeCard = (
    <StatCard
      label="Stored commodity"
      icon={<Box1 size={16} color={brand[700]} />}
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
      className={byCommodity.length ? "h-full cursor-help" : undefined}
    />
  );

  const scalar = (
    label: string,
    icon: React.ReactNode,
    metric: { value?: number; deltaLast2Months?: number } | undefined,
    caption: string,
    neutralTrend = false
  ) => (
    <StatCard
      label={label}
      icon={icon}
      value={formatQty(metric?.value ?? 0)}
      delta={formatDelta(metric?.deltaLast2Months)}
      trend={neutralTrend ? "flat" : trendOf(metric?.deltaLast2Months)}
      caption={caption}
      loading={loading}
    />
  );

  return (
    <StatGrid columns={4}>
      {scalar(
        "Clients",
        <People size={16} color={brand[700]} />,
        cards?.totalClients,
        "registered in the last 2 months"
      )}

      {byCommodity.length > 0 && !loading ? (
        <HoverCard position="bottom-start" shadow="md" withinPortal>
          <HoverCard.Target>
            <div>{volumeCard}</div>
          </HoverCard.Target>
          <HoverCard.Dropdown className="!p-3">
            <p className="mb-2 text-xs font-medium text-gray-500">
              By commodity
            </p>
            <ul className="flex max-h-64 min-w-52 flex-col gap-1.5 overflow-y-auto">
              {byCommodity.map((c, i) => (
                <li
                  key={`${c.commodityId ?? c.name ?? i}-${c.unit}`}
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

      {scalar(
        "Under lien",
        <BoxAdd size={16} color={brand[700]} />,
        cards?.underLien,
        "added in the last 2 months"
      )}
      {scalar(
        "Pending withdrawals",
        <Maximize size={16} color={brand[700]} />,
        cards?.pendingWithdrawal,
        "requests in the last 2 months",
        true
      )}
    </StatGrid>
  );
};
