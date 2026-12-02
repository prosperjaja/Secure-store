"use client";

import { useState } from "react";
import { Skeleton } from "@mantine/core";
import { Building, Buildings2, People, Receipt1 } from "iconsax-reactjs";
import { formatDate } from "@/src/lib/format";

import {
  TenantAdminItem,
  TenantManagerItem,
} from "@/src/api/types/admin-global";
import {
  useTenantDetail,
  useTenantManagers,
  useTenantWarehouses,
} from "@/src/hooks/admin-global/use-tenants";
import { useEnableUser } from "@/src/hooks/admin-global/use-admin-users";
import { DrawerShell, PillTabs, SectionCard } from "../shared/collateral-ui";
import { StatTile } from "../shared/analytics-ui";
import { formatNaira } from "../financier-dashboard/money";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { brand } from "../ui/tokens";
import { AddAdminModal } from "./add-admin-modal";
import { AdminAccess } from "./admin-access";
import {
  ContactEmailModal,
  DisableAccountModal,
  PersonActionKind,
  PersonRow,
  ResetLinkModal,
} from "./person-actions";

type Props = {
  tenant: TenantAdminItem;
  onClose: () => void;
};

type Tab = "warehouses" | "managers";

const naira = formatNaira;

/**
 * The GA's drill-down into an institution: commercial rollups, its admins
 * (with the recovery tools for when it's locked out), its warehouses and
 * the managers running them. Running the organisation stays with its
 * Tenant Admins: this view is oversight and recovery, not control.
 */
export const InstitutionDetailDrawer = ({ tenant, onClose }: Props) => {
  const [tab, setTab] = useState<Tab>("warehouses");
  const [adding, setAdding] = useState(false);
  // `open` drives the dialog; `action` keeps its content through the
  // closing fade.
  const [action, setAction] = useState<{
    kind: PersonActionKind;
    person: TenantManagerItem;
  } | null>(null);
  const [actionOpen, setActionOpen] = useState(false);

  // Re-enabling runs straight from a row's menu; the other actions have
  // their own dialogs, which stay open while they work.
  const enableUser = useEnableUser();
  const busy = enableUser.isPending;

  const detailQuery = useTenantDetail(tenant.id);
  const warehousesQuery = useTenantWarehouses(tenant.id);
  const staffQuery = useTenantManagers(tenant.id);

  const detail = detailQuery.data;
  const warehouses = warehousesQuery.data ?? [];
  const staff = staffQuery.data ?? [];
  const admins = staff.filter((p) => p.role === "TENANT_ADMIN");
  const managers = staff.filter((p) => p.role !== "TENANT_ADMIN");

  const act = (kind: PersonActionKind, person: TenantManagerItem) => {
    setAction({ kind, person });
    setActionOpen(true);
  };
  const enable = (person: TenantManagerItem) => enableUser.mutate(person.id);
  const closeAction = () => setActionOpen(false);

  return (
    <DrawerShell
      eyebrow="Institution"
      title={tenant.name}
      subtitle={
        detail?.contactEmail
          ? `${detail.contactEmail} · joined ${formatDate(tenant.createdAt)}`
          : `Joined ${formatDate(tenant.createdAt)}`
      }
      icon={<Buildings2 size={20} color="#fff" />}
      onClose={onClose}
      footer={
        <Button variant="default" onClick={onClose}>
          Close
        </Button>
      }
    >
      {/* Commercial position */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <StatTile
          label="Stored value"
          value={naira(detail?.storedValue)}
          loading={detailQuery.isLoading}
          icon={<Receipt1 size={16} color={brand[700]} />}
        />
        <StatTile
          label="Under lien"
          value={naira(detail?.lienedValue)}
          sub={
            detail?.activeLienCount != null
              ? `${detail.activeLienCount} active lien${detail.activeLienCount === 1 ? "" : "s"}`
              : undefined
          }
          loading={detailQuery.isLoading}
          icon={<Building size={16} color={brand[700]} />}
        />
        <StatTile
          label="Warehouses"
          value={tenant.warehouseCount}
          icon={<Building size={16} color={brand[700]} />}
        />
        <StatTile
          label="Clients"
          value={tenant.clientCount}
          sub={`${tenant.managerCount} manager${tenant.managerCount === 1 ? "" : "s"}`}
          icon={<People size={16} color={brand[700]} />}
        />
      </div>

      <AdminAccess
        tenantName={tenant.name}
        admins={admins}
        loading={staffQuery.isLoading}
        error={staffQuery.isError}
        onRetry={() => staffQuery.refetch()}
        busy={busy}
        onAdd={() => setAdding(true)}
        onAction={act}
        onEnable={enable}
      />

      <SectionCard
        icon={<Building size={16} color={brand[700]} />}
        iconColor={brand[700]}
        iconBg="bg-brand-50"
        tint="bg-white"
        ring="ring-gray-200"
        title="Operations"
        subtitle="Facilities, and the managers who run them."
      >
        <PillTabs
          layoutId="institution-detail-tabs"
          tabs={[
            {
              key: "warehouses" as Tab,
              label: "Warehouses",
              count: warehouses.length,
            },
            {
              key: "managers" as Tab,
              label: "Managers",
              count: managers.length,
            },
          ]}
          active={tab}
          onChange={setTab}
        />

        {tab === "warehouses" ? (
          warehousesQuery.isLoading ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} height={54} radius="md" />
              ))}
            </div>
          ) : warehousesQuery.isError ? (
            <p className="py-2 text-sm text-gray-500">
              Couldn&apos;t load the warehouses.{" "}
              <button
                type="button"
                onClick={() => warehousesQuery.refetch()}
                className="font-medium text-brand-700 hover:underline"
              >
                Try again
              </button>
            </p>
          ) : warehouses.length === 0 ? (
            <p className="text-sm text-gray-500 py-2">
              No warehouses registered yet.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {warehouses.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-3.5 py-3"
                >
                  <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                    <span className="text-sm font-medium text-gray-900 truncate">
                      {w.name}
                    </span>
                    <span className="text-xs text-gray-500 truncate">
                      {[w.code, w.location].filter(Boolean).join(" · ") || "—"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {typeof w.utilisationPct === "number" ? (
                      <div className="hidden w-24 flex-col items-end gap-1 sm:flex">
                        <span className="text-xs text-gray-500 tabular-nums">
                          {Math.round(w.utilisationPct)}% full
                        </span>
                        <span className="h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
                          <span
                            className="block h-full rounded-full bg-brand-600"
                            style={{
                              width: `${Math.min(100, Math.max(0, w.utilisationPct))}%`,
                            }}
                          />
                        </span>
                      </div>
                    ) : null}
                    <StatusBadge status={w.status} />
                  </div>
                </div>
              ))}
            </div>
          )
        ) : staffQuery.isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} height={54} radius="md" />
            ))}
          </div>
        ) : staffQuery.isError ? (
          <p className="py-2 text-sm text-gray-500">
            Couldn&apos;t load the managers.{" "}
            <button
              type="button"
              onClick={() => staffQuery.refetch()}
              className="font-medium text-brand-700 hover:underline"
            >
              Try again
            </button>
          </p>
        ) : managers.length === 0 ? (
          <p className="text-sm text-gray-500 py-2">
            No warehouse managers registered yet.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {managers.map((m) => (
              <PersonRow
                key={m.id}
                person={m}
                busy={busy}
                onAction={act}
                onEnable={enable}
              />
            ))}
          </div>
        )}
      </SectionCard>

      <AddAdminModal
        tenant={tenant}
        opened={adding}
        onClose={() => setAdding(false)}
      />
      <ResetLinkModal
        person={action?.person ?? null}
        opened={actionOpen && action?.kind === "reset"}
        onClose={closeAction}
      />
      <ContactEmailModal
        person={action?.person ?? null}
        opened={actionOpen && action?.kind === "contact"}
        onClose={closeAction}
      />
      <DisableAccountModal
        person={action?.person ?? null}
        opened={actionOpen && action?.kind === "disable"}
        onClose={closeAction}
        tenantName={tenant.name}
      />
    </DrawerShell>
  );
};
