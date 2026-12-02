"use client";

import { HoverCard } from "@mantine/core";
import {
  Clock,
  DocumentText,
  Lock,
  ReceiptText,
  ShieldTick,
  Weight,
} from "iconsax-reactjs";

import { StatCard, StatGrid, trendOf } from "../ui/stat-card";
import { brand } from "../ui/tokens";
import { useMeDashboard } from "../../hooks/me/use-me-dashboard";
import { MeDashboardCard } from "../../api/types/me";
import { WmUnitQty } from "../../api/types/wm";
import { formatDelta, formatQty, formatUnit } from "../../lib/format";

const nonZero = (rows?: WmUnitQty[]) =>
  (rows ?? []).filter((u) => typeof u.quantity === "number" && u.quantity > 0);

const LAST_2_MONTHS = "in the last 2 months";

/**
 * Client KPIs from GET /me/dashboard. Stored volume shows the largest unit
 * with the rest in the caption, and a per-commodity split on hover.
 */
export const ClientDashboardCards = () => {
  const { data, isLoading } = useMeDashboard();
  const cards = data?.cards;

  const volume = cards?.totalCommodity;
  const [primary, ...otherUnits] = nonZero(volume?.byUnit);
  const primaryDelta = volume?.deltaByUnit?.find(
    (d) => d.unit === primary?.unit
  )?.quantity;
  const byCommodity = volume?.byCommodity ?? [];

  const scalar = (
    label: string,
    card: MeDashboardCard | undefined,
    icon: React.ReactNode
  ) => (
    <StatCard
      label={label}
      icon={icon}
      value={formatQty(card?.value ?? 0)}
      delta={formatDelta(card?.deltaLast2Months)}
      trend={trendOf(card?.deltaLast2Months)}
      caption={LAST_2_MONTHS}
      loading={isLoading}
    />
  );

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
          : LAST_2_MONTHS
      }
      loading={isLoading}
      className={byCommodity.length ? "h-full cursor-help" : undefined}
    />
  );

  return (
    <StatGrid columns={3}>
      {byCommodity.length > 0 && !isLoading ? (
        <HoverCard position="bottom-start" shadow="md" withinPortal>
          <HoverCard.Target>
            <div>{volumeCard}</div>
          </HoverCard.Target>
          <HoverCard.Dropdown className="!p-3">
            <p className="mb-2 text-xs font-medium text-gray-500">
              By commodity
            </p>
            <ul className="flex min-w-52 flex-col gap-1.5">
              {byCommodity.map((c, i) => (
                <li
                  key={c.commodityId ?? `${c.name}-${c.unit}-${i}`}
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
        "Active receipts",
        cards?.activeReceipts,
        <ShieldTick size={16} color={brand[700]} />
      )}
      {scalar(
        "Total receipts",
        cards?.totalReceipts,
        <ReceiptText size={16} color={brand[700]} />
      )}
      {scalar(
        "Pledged to financiers",
        cards?.totalPledged,
        <DocumentText size={16} color={brand[700]} />
      )}
      {scalar(
        "Under lien",
        cards?.underLien,
        <Lock size={16} color={brand[700]} />
      )}
      {scalar(
        "Pending withdrawals",
        cards?.pendingWithdrawal,
        <Clock size={16} color={brand[700]} />
      )}
    </StatGrid>
  );
};
