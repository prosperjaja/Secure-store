"use client";

import { ArchiveBook, ImportSquare, ShieldTick, TickCircle } from "iconsax-reactjs";

import { StatCard, StatGrid } from "../ui/stat-card";
import { brand } from "../ui/tokens";
import { useReceiptStats } from "../../hooks/receipts/use-receipt-stats";
import { formatQty } from "../../lib/format";

/** Receipt counts from GET /receipts/stats, each with its share of the total. */
export const StatsCards = () => {
  const { data, isLoading } = useReceiptStats();

  const total = data?.totalIssued ?? data?.total ?? 0;
  const pledged = data?.totalPledged ?? 0;
  const withdrawn = data?.totalWithdrawn ?? 0;
  // Prefer the canonical bucket count; older payloads derive it.
  const active =
    data?.byGroup?.active ?? Math.max(total - pledged - withdrawn, 0);
  const share = (n: number) =>
    total > 0 ? `${Math.min(100, Math.round((n / total) * 100))}% of all receipts` : undefined;

  return (
    <StatGrid columns={4}>
      <StatCard
        label="Total receipts"
        icon={<ArchiveBook size={16} color={brand[700]} />}
        value={formatQty(total)}
        caption="issued to your account"
        loading={isLoading}
      />
      <StatCard
        label="Active"
        icon={<TickCircle size={16} color={brand[700]} />}
        value={formatQty(active)}
        caption={share(active) ?? "available to act on"}
        loading={isLoading}
      />
      <StatCard
        label="Pledged"
        icon={<ShieldTick size={16} color={brand[700]} />}
        value={formatQty(pledged)}
        caption={share(pledged) ?? "locked against loans"}
        loading={isLoading}
      />
      <StatCard
        label="Withdrawn"
        icon={<ImportSquare size={16} color={brand[700]} />}
        value={formatQty(withdrawn)}
        caption={share(withdrawn) ?? "taken out of storage"}
        loading={isLoading}
      />
    </StatGrid>
  );
};
