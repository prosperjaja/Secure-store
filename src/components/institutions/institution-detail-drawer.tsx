"use client";

import { useState } from "react";
import { Modal, Skeleton, Textarea } from "@mantine/core";
import {
  Building,
  Buildings2,
  People,
  Receipt1,
  Slash,
  TickCircle,
} from "iconsax-reactjs";

import { TenantAdminItem } from "@/src/api/types/admin-global";
import {
  useTenantDetail,
  useTenantManagers,
  useTenantWarehouses,
} from "@/src/hooks/admin-global/use-tenants";
import {
  useDisableUser,
  useEnableUser,
} from "@/src/hooks/admin-global/use-admin-users";
import { PersonAvatar } from "../shared/person-avatar";
import {
  ActionButton,
  DrawerShell,
  PILL,
  PillTabs,
  RowMenu,
  SectionCard,
  StatusPill,
  textareaClasses,
} from "../shared/collateral-ui";
import { StatTile } from "../shared/analytics-ui";

type Props = {
  tenant: TenantAdminItem;
  onClose: () => void;
};

type Tab = "warehouses" | "people";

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
  if (s === "SUSPENDED") return PILL.red("Suspended");
  if (s === "INACTIVE") return PILL.red("Disabled");
  if (s === "MAINTENANCE") return PILL.amber("Maintenance");
  return PILL.gray(s ? s.charAt(0) + s.slice(1).toLowerCase() : "—");
};

/**
 * The GA's read-only drill-down into an institution: commercial rollups,
 * its warehouses, and the managers running them. Operating on any of these
 * stays with the Tenant Admin — this view is oversight, not control.
 */
export const InstitutionDetailDrawer = ({ tenant, onClose }: Props) => {
  const [tab, setTab] = useState<Tab>("warehouses");
  const [disabling, setDisabling] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [reason, setReason] = useState("");

  const disableUser = useDisableUser();
  const enableUser = useEnableUser();

  const confirmDisable = () => {
    if (!disabling) return;
    disableUser.mutate(
      { userId: disabling.id, reason: reason.trim() || undefined },
      {
        onSuccess: () => {
          setDisabling(null);
          setReason("");
        },
      },
    );
  };

  const detailQuery = useTenantDetail(tenant.id);
  const warehousesQuery = useTenantWarehouses(tenant.id);
  const managersQuery = useTenantManagers(tenant.id);

  const detail = detailQuery.data;
  const warehouses = warehousesQuery.data ?? [];
  const managers = managersQuery.data ?? [];

  return (
    <DrawerShell
      eyebrow="Institution"
      title={tenant.name}
      subtitle={
        detail?.contactEmail
          ? `${detail.contactEmail} · joined ${new Date(tenant.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`
          : `Joined ${new Date(tenant.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`
      }
      icon={<Buildings2 size={20} color="#fff" variant="Bold" />}
      onClose={onClose}
      footer={
        <ActionButton variant="primary" onClick={onClose}>
          Close
        </ActionButton>
      }
    >
      {/* Commercial position */}
      <div className="grid grid-cols-2 gap-2.5">
        <StatTile
          label="Stored value"
          value={naira(detail?.storedValue)}
          tone="violet"
          loading={detailQuery.isLoading}
          icon={<Receipt1 size={16} color="#fff" variant="Bold" />}
        />
        <StatTile
          label="Under lien"
          value={naira(detail?.lienedValue)}
          sub={
            detail?.activeLienCount != null
              ? `${detail.activeLienCount} active lien${detail.activeLienCount === 1 ? "" : "s"}`
              : undefined
          }
          tone="amber"
          loading={detailQuery.isLoading}
          icon={<Building size={16} color="#fff" variant="Bold" />}
        />
        <StatTile
          label="Warehouses"
          value={tenant.warehouseCount}
          tone="blue"
          icon={<Building size={16} color="#fff" variant="Bold" />}
        />
        <StatTile
          label="Clients"
          value={tenant.clientCount}
          sub={`${tenant.managerCount} manager${tenant.managerCount === 1 ? "" : "s"}`}
          tone="teal"
          icon={<People size={16} color="#fff" variant="Bold" />}
        />
      </div>

      <SectionCard
        icon={<Building size={16} color="currentColor" variant="Bold" />}
        iconColor="#5925DC"
        iconBg="bg-[#F4F3FF]"
        tint="bg-white"
        ring="ring-[#E4E7EC]"
        title="Operations"
        subtitle="Facilities, and the admins and managers who run them."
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
              key: "people" as Tab,
              label: "People",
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
          ) : warehouses.length === 0 ? (
            <p className="text-sm text-[#667085] py-2">
              No warehouses registered yet.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {warehouses.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-3.5 py-3"
                >
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#EFF8FF] flex-shrink-0">
                    <Building size={16} color="#175CD3" variant="Bold" />
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                    <span className="text-sm font-semibold text-[#101828] truncate">
                      {w.name}
                    </span>
                    <span className="text-xs text-[#667085] truncate">
                      {[w.code, w.location].filter(Boolean).join(" · ") || "—"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {typeof w.utilisationPct === "number" ? (
                      <div className="flex flex-col items-end gap-1 w-24">
                        <span className="text-[10px] font-semibold text-[#667085] tabular-nums">
                          {Math.round(w.utilisationPct)}% full
                        </span>
                        <span className="h-1.5 w-full rounded-full bg-[#F2F4F7] overflow-hidden">
                          <span
                            className="block h-full rounded-full bg-gradient-to-r from-[#7a4cff] to-[#5925DC]"
                            style={{
                              width: `${Math.min(100, Math.max(0, w.utilisationPct))}%`,
                            }}
                          />
                        </span>
                      </div>
                    ) : null}
                    <StatusPill style={statusPill(w.status)} />
                  </div>
                </div>
              ))}
            </div>
          )
        ) : managersQuery.isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} height={54} radius="md" />
            ))}
          </div>
        ) : managers.length === 0 ? (
          <p className="text-sm text-[#667085] py-2">
            No admins or managers registered yet.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {managers.map((m) => {
              const disabled = m.status?.toUpperCase() === "INACTIVE";
              const busy = disableUser.isPending || enableUser.isPending;
              return (
                <div
                  key={m.id}
                  className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
                    disabled
                      ? "border-gray-100 bg-[#FCFCFD]"
                      : "border-gray-100 bg-white"
                  }`}
                >
                  <span className={disabled ? "opacity-50" : undefined}>
                    <PersonAvatar
                      name={`${m.firstName} ${m.lastName}`}
                      size={36}
                    />
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={`text-sm font-semibold truncate ${
                          disabled ? "text-[#98A2B3]" : "text-[#101828]"
                        }`}
                      >
                        {m.firstName} {m.lastName}
                      </span>
                      {m.role ? (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#F2F4F7] text-[#475467] shrink-0">
                          {m.role === "TENANT_ADMIN" ? "Admin" : "Manager"}
                        </span>
                      ) : null}
                    </span>
                    <span className="text-xs text-[#667085] truncate">
                      {m.email}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    {typeof m.warehouseCount === "number" && !disabled ? (
                      <span className="text-[11px] text-[#667085] whitespace-nowrap">
                        {m.warehouseCount} warehouse
                        {m.warehouseCount === 1 ? "" : "s"}
                      </span>
                    ) : null}
                    <StatusPill style={statusPill(m.status)} />
                    <RowMenu
                      items={[
                        disabled
                          ? {
                              label: "Re-enable account",
                              icon: <TickCircle size={15} color="#16A34A" />,
                              disabled: busy,
                              onClick: () => enableUser.mutate(m.id),
                            }
                          : {
                              label: "Disable account",
                              icon: <Slash size={15} color="#D92D20" />,
                              danger: true,
                              disabled: busy,
                              onClick: () =>
                                setDisabling({
                                  id: m.id,
                                  name: `${m.firstName} ${m.lastName}`,
                                }),
                            },
                      ]}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      {/* Person-level disable — one individual, not the organisation. */}
      <Modal
        opened={Boolean(disabling)}
        onClose={() => {
          setDisabling(null);
          setReason("");
        }}
        centered
        radius="lg"
        size="md"
        overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
        title={
          <span className="text-base font-semibold tracking-tight text-[#101828]">
            Disable account
          </span>
        }
        classNames={{ header: "!pb-2", content: "!shadow-2xl" }}
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-[#667085] leading-relaxed">
            <span className="font-semibold text-[#101828]">
              {disabling?.name}
            </span>{" "}
            won&apos;t be able to sign in again until re-enabled. This affects
            only this person —{" "}
            <span className="font-medium text-[#344054]">{tenant.name}</span>{" "}
            and their colleagues carry on as normal.
          </p>
          <Textarea
            label="Reason (optional)"
            placeholder="e.g. left the organisation"
            minRows={2}
            value={reason}
            onChange={(e) => setReason(e.currentTarget.value)}
            classNames={textareaClasses}
          />
          <div className="flex items-center justify-end gap-3">
            <ActionButton
              variant="subtle"
              onClick={() => {
                setDisabling(null);
                setReason("");
              }}
              disabled={disableUser.isPending}
            >
              Cancel
            </ActionButton>
            <ActionButton
              variant="danger"
              onClick={confirmDisable}
              disabled={disableUser.isPending}
            >
              {disableUser.isPending ? "Disabling…" : "Disable account"}
            </ActionButton>
          </div>
        </div>
      </Modal>
    </DrawerShell>
  );
};
