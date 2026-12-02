"use client";

import { Box1, DocumentText, Lock1, People } from "iconsax-reactjs";

import { useTenantAdminDashboard } from "../../hooks/dashboard/use-tenant-admin-dashboard";
import { formatDelta, formatQty, formatUnit } from "../../lib/format";
import { StatCard, StatGrid, trendOf } from "../ui/stat-card";
import { brand } from "../ui/tokens";

/**
 * Tenant-wide KPI band. Stored commodity reads from `totalCommodity.byUnit`
 * (unit-honest); METRIC_TON leads when present, otherwise the largest unit,
 * with the remaining units listed in the caption.
 */
export const TenantAdminKpis = () => {
  const dashboard = useTenantAdminDashboard();
  const cards = dashboard.data?.cards;
  const loading = dashboard.isLoading;

  const byUnit = (cards?.totalCommodity?.byUnit ?? []).filter(
    (u) => typeof u.quantity === "number" && u.quantity > 0
  );
  const legacyMt = cards?.totalCommodityMt?.value;
  const units =
    byUnit.length > 0
      ? [...byUnit].sort((a, b) =>
          a.unit === "METRIC_TON"
            ? -1
            : b.unit === "METRIC_TON"
              ? 1
              : (b.quantity ?? 0) - (a.quantity ?? 0)
        )
      : typeof legacyMt === "number" && legacyMt > 0
        ? [{ unit: "METRIC_TON", quantity: legacyMt }]
        : [];
  const [primary, ...others] = units;

  const clients = cards?.totalClients;
  const lien = cards?.underLien;
  const pending = cards?.pendingWithdrawal;

  return (
    <StatGrid columns={4}>
      <StatCard
        label="Clients"
        icon={<People size={16} color={brand[700]} />}
        value={formatQty(clients?.value ?? 0)}
        delta={formatDelta(clients?.deltaLast2Months)}
        trend={trendOf(clients?.deltaLast2Months)}
        caption="in the last 2 months"
        loading={loading}
      />
      <StatCard
        label="Stored commodity"
        icon={<Box1 size={16} color={brand[700]} />}
        value={primary ? formatQty(primary.quantity) : "0"}
        unit={primary ? formatUnit(primary.unit) : undefined}
        caption={
          others.length
            ? `plus ${others
                .map((u) => `${formatQty(u.quantity)} ${formatUnit(u.unit)}`)
                .join(" · ")}`
            : "across all warehouses"
        }
        loading={loading}
      />
      <StatCard
        label="Under lien"
        icon={<Lock1 size={16} color={brand[700]} />}
        value={formatQty(lien?.value ?? 0)}
        delta={formatDelta(lien?.deltaLast2Months)}
        trend="flat"
        caption="in the last 2 months"
        loading={loading}
      />
      <StatCard
        label="Pending withdrawals"
        icon={<DocumentText size={16} color={brand[700]} />}
        value={formatQty(pending?.value ?? 0)}
        caption={
          (pending?.value ?? 0) > 0
            ? "waiting on payment or approval"
            : "nothing waiting"
        }
        loading={loading}
      />
    </StatGrid>
  );
};
