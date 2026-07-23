"use client";

import { Skeleton } from "@mantine/core";
import { Box1, Building, Buildings2, People, Receipt1 } from "iconsax-reactjs";

import { NetworkWarehouseItem } from "@/src/api/types/admin-global";
import { useTenantManagers } from "@/src/hooks/admin-global/use-tenants";
import { PersonAvatar } from "../shared/person-avatar";
import {
  ActionButton,
  DrawerShell,
  PILL,
  SectionCard,
  StatusPill,
} from "../shared/collateral-ui";
import { StatTile } from "../shared/analytics-ui";

type Props = {
  warehouse: NetworkWarehouseItem;
  onClose: () => void;
};

const naira = (v?: string | null) => {
  const n = Number(v);
  if (v == null || Number.isNaN(n)) return "—";
  if (n >= 1_000_000_000) return `₦${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`;
  return `₦${n.toLocaleString()}`;
};

const statusPill = (status?: string) => {
  const s = (status ?? "").toUpperCase();
  if (s === "ACTIVE") return PILL.green("Active");
  if (s === "MAINTENANCE") return PILL.amber("Maintenance");
  if (s === "INACTIVE") return PILL.gray("Inactive");
  return PILL.gray(s ? s.charAt(0) + s.slice(1).toLowerCase() : "—");
};

const Row = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-start justify-between gap-4 px-3.5 py-2.5">
    <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider pt-0.5">
      {label}
    </span>
    <span className="text-sm font-medium text-[#101828] text-right min-w-0">
      {value}
    </span>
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
  const utilisationTone =
    utilisation == null
      ? "#98A2B3"
      : utilisation >= 90
        ? "#B54708"
        : utilisation >= 70
          ? "#5925DC"
          : "#0E9384";

  return (
    <DrawerShell
      eyebrow={w.tenantName}
      title={w.name}
      subtitle={
        [w.code, w.location].filter(Boolean).join(" · ") ||
        "Facility on the SecureStore network"
      }
      icon={<Building size={20} color="#fff" variant="Bold" />}
      onClose={onClose}
      footer={
        <ActionButton variant="primary" onClick={onClose}>
          Close
        </ActionButton>
      }
    >
      <div className="grid grid-cols-2 gap-2.5">
        <StatTile
          label="Stored value"
          value={naira(w.storedValue)}
          tone="violet"
          icon={<Receipt1 size={16} color="#fff" variant="Bold" />}
        />
        <StatTile
          label="Under lien"
          value={naira(w.lienedValue)}
          tone="amber"
          icon={<Box1 size={16} color="#fff" variant="Bold" />}
        />
        <StatTile
          label="Clients"
          value={w.clientCount ?? "—"}
          tone="teal"
          icon={<People size={16} color="#fff" variant="Bold" />}
        />
        <StatTile
          label="Active receipts"
          value={w.activeReceipts ?? "—"}
          tone="blue"
          icon={<Receipt1 size={16} color="#fff" variant="Bold" />}
        />
      </div>

      {/* Capacity */}
      <SectionCard
        icon={<Box1 size={16} color="currentColor" variant="Bold" />}
        iconColor="#5925DC"
        iconBg="bg-[#F4F3FF]"
        tint="bg-white"
        ring="ring-[#E4E7EC]"
        title="Capacity"
        subtitle="How full the facility is right now."
      >
        {utilisation == null ? (
          <p className="text-sm text-[#667085]">
            No utilisation figure — the facility has no declared capacity, or
            it stores commodities whose unit can&apos;t be converted to
            tonnes yet.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between">
              <span
                className="text-2xl font-bold tabular-nums"
                style={{ color: utilisationTone }}
              >
                {Math.round(utilisation)}%
              </span>
              <span className="text-xs text-[#667085]">
                of {w.capacityMt ? `${w.capacityMt} MT` : "declared capacity"}
              </span>
            </div>
            <span className="h-2.5 rounded-full bg-[#F2F4F7] overflow-hidden">
              <span
                className="block h-full rounded-full transition-all"
                style={{
                  width: `${utilisation}%`,
                  backgroundColor: utilisationTone,
                }}
              />
            </span>
          </div>
        )}
      </SectionCard>

      {/* Facility details */}
      <SectionCard
        icon={<Buildings2 size={16} color="currentColor" variant="Bold" />}
        iconColor="#175CD3"
        iconBg="bg-[#EFF8FF]"
        tint="bg-white"
        ring="ring-[#E4E7EC]"
        title="Details"
      >
        <div className="rounded-xl border border-gray-100 bg-white divide-y divide-gray-100">
          <Row label="Institution" value={w.tenantName} />
          <Row
            label="Code"
            value={
              w.code ? (
                <span className="font-mono text-xs tracking-wider">
                  {w.code}
                </span>
              ) : (
                <span className="text-[#98A2B3]">Not set</span>
              )
            }
          />
          <Row
            label="Location"
            value={w.location ?? <span className="text-[#98A2B3]">—</span>}
          />
          <Row
            label="Capacity"
            value={
              w.capacityMt ? (
                `${Number(w.capacityMt).toLocaleString()} MT`
              ) : (
                <span className="text-[#98A2B3]">Not declared</span>
              )
            }
          />
          <Row label="Status" value={<StatusPill style={statusPill(w.status)} />} />
        </div>
      </SectionCard>

      {/* Managers */}
      <SectionCard
        icon={<People size={16} color="currentColor" variant="Bold" />}
        iconColor="#0E9384"
        iconBg="bg-[#F0FDF9]"
        tint="bg-white"
        ring="ring-[#E4E7EC]"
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
          <p className="text-sm text-[#667085]">
            No warehouse managers registered at this institution yet.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {managers.map((m) => {
              const disabled = m.status?.toUpperCase() === "INACTIVE";
              return (
                <div
                  key={m.id}
                  className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-3.5 py-2.5"
                >
                  <span className={disabled ? "opacity-50" : undefined}>
                    <PersonAvatar
                      name={`${m.firstName} ${m.lastName}`}
                      size={32}
                    />
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                    <span
                      className={`text-sm font-semibold truncate ${
                        disabled ? "text-[#98A2B3]" : "text-[#101828]"
                      }`}
                    >
                      {m.firstName} {m.lastName}
                    </span>
                    <span className="text-xs text-[#667085] truncate">
                      {m.managerCode ? (
                        <span className="font-mono">{m.managerCode}</span>
                      ) : (
                        m.email
                      )}
                    </span>
                  </div>
                  {disabled ? (
                    <StatusPill style={PILL.red("Disabled")} />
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
