"use client";

import { Box1, Lock, ReceiptItem, TickCircle } from "iconsax-reactjs";

import { StatCard, StatGrid } from "../ui/stat-card";
import { brand } from "../ui/tokens";
import { useCommodityOverview } from "../../hooks/commodities/use-commodity-overview";
import { formatQty, formatUnit } from "../../lib/format";

interface CommoditySummaryStatsProps {
  commodityId: string | null;
  fallbackUnit?: string;
}

/** Quantity KPIs for one commodity from GET /commodities/:id/overview. */
export const CommoditySummaryStats = ({
  commodityId,
  fallbackUnit,
}: CommoditySummaryStatsProps) => {
  const { data, isLoading } = useCommodityOverview(commodityId);

  const unit = formatUnit(data?.unit ?? fallbackUnit) || undefined;
  const total = data?.totalQuantity ?? 0;
  const available = data?.availableQuantity ?? 0;
  // Backend ships `lockedQuantity` (HELD_WITHDRAWAL + HELD_LOAN +
  // HELD_TRADE). Older payloads fall back to total − available − pending.
  const locked =
    typeof data?.lockedQuantity === "number"
      ? data.lockedQuantity
      : Math.max(total - available - (data?.pendingQuantity ?? 0), 0);
  const pending = data?.pendingQuantity ?? 0;

  return (
    <StatGrid columns={4}>
      <StatCard
        label="Total volume held"
        icon={<Box1 size={16} color={brand[700]} />}
        value={formatQty(total)}
        unit={unit}
        caption={
          pending > 0
            ? `includes ${formatQty(pending)} ${unit ?? ""} awaiting approval`
            : "across all your receipts"
        }
        loading={isLoading}
      />
      <StatCard
        label="Available"
        icon={<TickCircle size={16} color={brand[700]} />}
        value={formatQty(available)}
        unit={unit}
        caption="free to withdraw, pledge or trade"
        loading={isLoading}
      />
      <StatCard
        label="Locked"
        icon={<Lock size={16} color={brand[700]} />}
        value={formatQty(locked)}
        unit={unit}
        caption="held for a withdrawal, loan or trade"
        loading={isLoading}
      />
      <StatCard
        label="Active receipts"
        icon={<ReceiptItem size={16} color={brand[700]} />}
        value={formatQty(data?.activeReceiptCount ?? 0)}
        caption="receipts you can act on"
        loading={isLoading}
      />
    </StatGrid>
  );
};
