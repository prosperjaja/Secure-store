"use client";

import { Skeleton } from "@mantine/core";
import { Box1, Building, Buildings2, People, Receipt1 } from "iconsax-reactjs";

import { NetworkWarehouseItem } from "@/src/api/types/admin-global";
import { useTenantManagers } from "@/src/hooks/admin-global/use-tenants";
import { PersonAvatar } from "../shared/person-avatar";
import { DrawerShell, SectionCard } from "../shared/collateral-ui";
import { StatTile } from "../shared/analytics-ui";
import { formatNaira } from "../financier-dashboard/money";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { brand } from "../ui/tokens";

type Props = {
  warehouse: NetworkWarehouseItem;
  onClose: () => void;
};

const naira = formatNaira;

const Row = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-start justify-between gap-4 px-3.5 py-2.5">
    <dt className="shrink-0 text-sm text-gray-500">{label}</dt>
    <dd className="min-w-0 text-right text-sm font-medium text-gray-900">
      {value}
    </dd>
  </div>
);

/**
 * GA drill-down on a single facility. Read-only: the operator sees where
 * stock sits and who runs the place, but the tenant runs its own house.
 */
export const WarehouseDetailDrawer = ({ warehouse: w, onClose }: Props) => {
  // Managers are listed per tenant; narrow to this warehouse's staff when
  // the BE supplies assignments, otherwise show the tenant's roster.
  const managersQuery = useTenantManagers(w.tenantId);
  const managers = managersQuery.data ?? [];

  const utilisation =
    typeof w.utilisationPct === "number"
      ? Math.min(100, Math.max(0, w.utilisationPct))
      : null;
  const nearlyFull = utilisation != null && utilisation >= 90;

  return (
    <DrawerShell
      eyebrow={w.tenantName}
      title={w.name}
      subtitle={
        [w.code, w.location].filter(Boolean).join(" · ") ||
        "Facility on the SecureStore network"
      }
      icon={<Building size={20} color="#fff" />}
      onClose={onClose}
      footer={
        <Button variant="default" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <StatTile
          label="Stored value"
          value={naira(w.storedValue)}
          icon={<Receipt1 size={16} color={brand[700]} />}
        />
        <StatTile
          label="Under lien"
          value={naira(w.lienedValue)}
          icon={<Box1 size={16} color={brand[700]} />}
        />
        <StatTile
          label="Clients"
          value={w.clientCount ?? "—"}
          icon={<People size={16} color={brand[700]} />}
        />
        <StatTile
          label="Active receipts"
          value={w.activeReceipts ?? "—"}
          icon={<Receipt1 size={16} color={brand[700]} />}
        />
      </div>

      {/* Capacity */}
      <SectionCard
        icon={<Box1 size={16} color={brand[700]} />}
        iconColor={brand[700]}
        iconBg="bg-brand-50"
        tint="bg-white"
        ring="ring-gray-200"
        title="Capacity"
        subtitle="How full the facility is right now."
      >
        {utilisation == null ? (
          <p className="text-sm text-gray-500">
            No utilisation figure — the facility has no declared capacity, or
            it stores commodities whose unit can&apos;t be converted to
            tonnes yet.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-2xl font-semibold text-gray-900 tabular-nums">
                {Math.round(utilisation)}%
              </span>
              <span className="text-xs text-gray-500">
                {nearlyFull ? "Nearly full · " : ""}of{" "}
                {w.capacityMt
                  ? `${Number(w.capacityMt).toLocaleString()} MT`
                  : "declared capacity"}
              </span>
            </div>
            <span className="h-2 overflow-hidden rounded-full bg-gray-100">
              <span
                className={`block h-full rounded-full ${nearlyFull ? "bg-warning-500" : "bg-brand-600"}`}
                style={{ width: `${utilisation}%` }}
              />
            </span>
          </div>
        )}
      </SectionCard>

      {/* Facility details */}
      <SectionCard
        icon={<Buildings2 size={16} color={brand[700]} />}
        iconColor={brand[700]}
        iconBg="bg-brand-50"
        tint="bg-white"
        ring="ring-gray-200"
        title="Details"
      >
        <dl className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
          <Row label="Institution" value={w.tenantName} />
          <Row
            label="Code"
            value={
              w.code ? (
                <span className="font-mono text-xs">
                  {w.code}
                </span>
              ) : (
                <span className="text-gray-500">Not set</span>
              )
            }
          />
          <Row
            label="Location"
            value={w.location ?? <span className="text-gray-500">—</span>}
          />
          <Row
            label="Capacity"
            value={
              w.capacityMt ? (
                `${Number(w.capacityMt).toLocaleString()} MT`
              ) : (
                <span className="text-gray-500">Not declared</span>
              )
            }
          />
          <Row label="Status" value={<StatusBadge status={w.status} />} />
        </dl>
      </SectionCard>

      {/* Managers */}
      <SectionCard
        icon={<People size={16} color={brand[700]} />}
        iconColor={brand[700]}
        iconBg="bg-brand-50"
        tint="bg-white"
        ring="ring-gray-200"
        title="Managers"
        subtitle={`Warehouse managers at ${w.tenantName}.`}
      >
        {managersQuery.isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} height={52} radius="md" />
            ))}
          </div>
        ) : managers.length === 0 ? (
          <p className="text-sm text-gray-500">
            No warehouse managers registered at this institution yet.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {managers.map((m) => {
              const disabled = m.status?.toUpperCase() === "INACTIVE";
              return (
                <div
                  key={m.id}
                  className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-3.5 py-2.5"
                >
                  <span className={disabled ? "opacity-50" : undefined}>
                    <PersonAvatar
                      name={`${m.firstName} ${m.lastName}`}
                      size={32}
                    />
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                    <span
                      className={`text-sm font-medium truncate ${
                        disabled ? "text-gray-500" : "text-gray-900"
                      }`}
                    >
                      {m.firstName} {m.lastName}
                    </span>
                    <span className="text-xs text-gray-500 truncate">
                      {m.managerCode ? (
                        <span className="font-mono">{m.managerCode}</span>
                      ) : (
                        m.email
                      )}
                    </span>
                  </div>
                  {disabled ? (
                    <StatusBadge tone="danger" label="Disabled" />
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>
    </DrawerShell>
  );
};
