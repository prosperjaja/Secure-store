"use client";

import { useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { Modal, Textarea } from "@mantine/core";
import {
  Add,
  Buildings2,
  Building,
  People,
  ShieldTick,
  Slash,
  TickCircle,
} from "iconsax-reactjs";

import { TenantAdminItem, TenantStatus } from "@/src/api/types/admin-global";
import {
  useReactivateTenant,
  useSuspendTenant,
  useTenants,
} from "@/src/hooks/admin-global/use-tenants";
import { useDrawerContext } from "../providers/drawer-provider";
import {
  ActionButton,
  ListState,
  PILL,
  PageHeader,
  PillTabs,
  RowMenu,
  SearchInput,
  StatusPill,
  TableShell,
  cellClass,
  cellMuted,
  rowClass,
  textareaClasses,
} from "../shared/collateral-ui";
import { AddInstitutionForm } from "./add-institution-form";
import { InstitutionDetailDrawer } from "./institution-detail-drawer";

type StatusTab = TenantStatus | "ALL";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/**
 * Global Admin › Institutions. The platform operator's register of
 * collateral-management businesses — onboard, monitor, suspend.
 */
export const Institutions = () => {
  const { openDrawer, closeDrawer } = useDrawerContext();

  const [tab, setTab] = useState<StatusTab>("ALL");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [suspending, setSuspending] = useState<TenantAdminItem | null>(null);
  const [reason, setReason] = useState("");

  const params = useMemo(
    () => ({
      ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
      ...(tab !== "ALL" ? { status: tab } : {}),
    }),
    [debouncedSearch, tab],
  );

  const tenantsQuery = useTenants(params);
  const suspendTenant = useSuspendTenant();
  const reactivateTenant = useReactivateTenant();

  const tenants = tenantsQuery.data?.items ?? [];

  const openCreate = () =>
    openDrawer({
      component: <AddInstitutionForm onClose={closeDrawer} />,
      size: "42%",
    });

  const openDetail = (tenant: TenantAdminItem) =>
    openDrawer({
      component: (
        <InstitutionDetailDrawer tenant={tenant} onClose={closeDrawer} />
      ),
      size: "45%",
    });

  const confirmSuspend = () => {
    if (!suspending) return;
    suspendTenant.mutate(
      { id: suspending.id, reason: reason.trim() || undefined },
      {
        onSuccess: () => {
          setSuspending(null);
          setReason("");
        },
      },
    );
  };

  return (
    <div className="relative flex-1 flex flex-col overflow-auto">
      <div className="relative z-10 flex flex-col gap-5 p-6">
        <PageHeader
          eyebrow="Platform"
          title="Institutions"
          subtitle="Collateral-management businesses operating on SecureStore. Onboard a new one, or drill into its warehouses and managers."
          icon={<Buildings2 size={20} color="#fff" variant="Bold" />}
          actions={
            <ActionButton
              variant="primary"
              onClick={openCreate}
              className="!bg-white !bg-none !text-[#3850d9] !shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)] hover:!bg-white/95"
            >
              <Add size={16} color="#3850d9" />
              Add Institution
            </ActionButton>
          }
        />

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <PillTabs
            layoutId="institutions-status-tabs"
            tabs={[
              { key: "ALL" as StatusTab, label: "All" },
              { key: "ACTIVE" as StatusTab, label: "Active" },
              { key: "SUSPENDED" as StatusTab, label: "Suspended" },
            ]}
            active={tab}
            onChange={setTab}
          />
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search institutions…"
            className="w-full sm:w-80"
          />
        </div>

        <ListState
          loading={tenantsQuery.isLoading}
          error={tenantsQuery.isError}
          empty={tenants.length === 0}
          emptyTitle="No institutions yet"
          emptyMessage="Onboard a collateral manager to get them operating on the platform."
          emptyIcon={<Buildings2 size={22} color="#5925DC" variant="Bold" />}
          emptyAction={
            <ActionButton variant="primary" size="sm" onClick={openCreate}>
              <Add size={14} color="#fff" />
              Add Institution
            </ActionButton>
          }
          onRetry={() => tenantsQuery.refetch()}
        />

        {!tenantsQuery.isLoading && !tenantsQuery.isError && tenants.length > 0 && (
          <TableShell
            minWidth={960}
            headers={[
              "Institution",
              "Warehouses",
              "Managers",
              "Clients",
              "Onboarded",
              "Status",
              "",
            ]}
          >
            {tenants.map((t) => (
              <tr key={t.id} className={rowClass}>
                <td className={cellClass}>
                  <button
                    type="button"
                    onClick={() => openDetail(t)}
                    className="flex items-center gap-3 text-left cursor-pointer group"
                  >
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#F4F3FF] border border-[#E0DDFF] flex-shrink-0">
                      <Buildings2 size={16} color="#5925DC" variant="Bold" />
                    </span>
                    <span className="flex flex-col min-w-0">
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-[#101828] truncate group-hover:text-[#5925DC] transition-colors">
                          {t.name}
                        </span>
                        {t.type === "INTERNAL" && (
                          <span
                            title="SecureStore's own operation"
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#F4F3FF] text-[#5925DC] ring-1 ring-inset ring-[#E0DDFF] shrink-0"
                          >
                            <ShieldTick size={10} color="#5925DC" variant="Bold" />
                            Internal
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-[#98A2B3] font-mono truncate">
                        {t.slug}
                      </span>
                    </span>
                  </button>
                </td>
                <td className={cellClass}>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Building size={14} color="#98A2B3" />
                    {t.warehouseCount}
                  </span>
                </td>
                <td className={cellClass}>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <People size={14} color="#98A2B3" />
                    {t.managerCount}
                  </span>
                </td>
                <td className={`${cellClass} tabular-nums`}>{t.clientCount}</td>
                <td className={cellMuted}>{formatDate(t.createdAt)}</td>
                <td className="py-3.5 px-4">
                  <StatusPill
                    style={
                      t.status === "ACTIVE"
                        ? PILL.green("Active")
                        : PILL.red("Suspended")
                    }
                  />
                </td>
                <td className="py-3.5 px-4 text-right">
                  <RowMenu
                    items={[
                      {
                        label: "View details",
                        icon: <Buildings2 size={15} color="#667085" />,
                        onClick: () => openDetail(t),
                      },
                      // Suspension is the commercial lever against a
                      // licensee — never pointed at our own operation.
                      ...(t.type === "INTERNAL"
                        ? [
                            {
                              label: "Internal — cannot suspend",
                              icon: <Slash size={15} color="#98A2B3" />,
                              disabled: true,
                              onClick: () => undefined,
                            },
                          ]
                        : [
                            t.status === "ACTIVE"
                              ? {
                                  label: "Suspend organisation",
                                  icon: <Slash size={15} color="#D92D20" />,
                                  danger: true,
                                  onClick: () => setSuspending(t),
                                }
                              : {
                                  label: "Reactivate",
                                  icon: (
                                    <TickCircle size={15} color="#16A34A" />
                                  ),
                                  onClick: () => reactivateTenant.mutate(t.id),
                                },
                          ]),
                    ]}
                  />
                </td>
              </tr>
            ))}
          </TableShell>
        )}
      </div>

      {/* Suspend confirmation */}
      <Modal
        opened={Boolean(suspending)}
        onClose={() => {
          setSuspending(null);
          setReason("");
        }}
        centered
        radius="lg"
        size="md"
        overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
        title={
          <span className="text-base font-semibold tracking-tight text-[#101828]">
            Suspend institution
          </span>
        }
        classNames={{ header: "!pb-2", content: "!shadow-2xl" }}
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-[#667085] leading-relaxed">
            Suspending{" "}
            <span className="font-semibold text-[#101828]">
              {suspending?.name}
            </span>{" "}
            is the commercial lever — use it when the organisation is
            delinquent, not to remove one person.
          </p>
          <div className="rounded-xl border border-gray-100 bg-[#FCFCFD] divide-y divide-gray-100 text-xs">
            <div className="flex items-start gap-2 px-3.5 py-2.5">
              <Slash size={14} color="#D92D20" className="mt-px shrink-0" />
              <span className="text-[#475467]">
                Their <span className="font-semibold">admins and warehouse
                managers</span> can&apos;t sign in.
              </span>
            </div>
            <div className="flex items-start gap-2 px-3.5 py-2.5">
              <TickCircle
                size={14}
                color="#16A34A"
                className="mt-px shrink-0"
              />
              <span className="text-[#475467]">
                Their <span className="font-semibold">clients keep access</span>{" "}
                — the commodities are their property. Financiers keep
                visibility of their liens.
              </span>
            </div>
          </div>
          <p className="text-xs text-[#98A2B3]">
            Stored commodities and existing liens are untouched. Reversible at
            any time.
          </p>
          <Textarea
            label="Reason (optional)"
            placeholder="Noted on the audit trail"
            minRows={2}
            value={reason}
            onChange={(e) => setReason(e.currentTarget.value)}
            classNames={textareaClasses}
          />
          <div className="flex items-center justify-end gap-3">
            <ActionButton
              variant="subtle"
              onClick={() => {
                setSuspending(null);
                setReason("");
              }}
              disabled={suspendTenant.isPending}
            >
              Cancel
            </ActionButton>
            <ActionButton
              variant="danger"
              onClick={confirmSuspend}
              disabled={suspendTenant.isPending}
            >
              {suspendTenant.isPending ? "Suspending…" : "Suspend"}
            </ActionButton>
          </div>
        </div>
      </Modal>
    </div>
  );
};
