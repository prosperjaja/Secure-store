"use client";

import { useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { Modal, Textarea } from "@mantine/core";
import {
  Add,
  Buildings2,
  ShieldTick,
  Slash,
  TickCircle,
} from "iconsax-reactjs";

import { TenantAdminItem, TenantStatus } from "@/src/api/types/admin-global";
import {
  useReactivateTenant,
  useSuspendTenant,
  useTenantDetail,
  useTenants,
} from "@/src/hooks/admin-global/use-tenants";
import { formatDate } from "@/src/lib/format";
import { useLinkedDrawer } from "@/src/hooks/use-linked-drawer";
import { useDrawerContext } from "../providers/drawer-provider";
import {
  PillTabs,
  RowMenu,
  textareaClasses,
} from "../shared/collateral-ui";
import { Column, DataTable } from "../ui/data-table";
import { SearchField } from "../ui/filters";
import { Button } from "../ui/mantine/button";
import { Page, PageHeader, Toolbar } from "../ui/page";
import { StatusBadge } from "../ui/status-badge";
import { brand, gray, semantic } from "../ui/tokens";
import { AddInstitutionForm } from "./add-institution-form";
import { InstitutionDetailDrawer } from "./institution-detail-drawer";
import { useUrlAction } from "@/src/hooks/use-url-action";

type StatusTab = TenantStatus | "ALL";

/**
 * Global Admin › Institutions. The platform operator's register of
 * collateral-management businesses — onboard, monitor, suspend.
 */
export const Institutions = () => {
  const { openDrawer, closeDrawer } = useDrawerContext();

  const [tab, setTab] = useState<StatusTab>("ALL");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);
  const [suspending, setSuspending] = useState<TenantAdminItem | null>(null);
  const [reason, setReason] = useState("");

  const params = useMemo(
    () => ({
      ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
      ...(tab !== "ALL" ? { status: tab } : {}),
      ...(page > 1 ? { page } : {}),
    }),
    [debouncedSearch, tab, page],
  );

  const tenantsQuery = useTenants(params);
  const suspendTenant = useSuspendTenant();
  const reactivateTenant = useReactivateTenant();

  const openCreate = () =>
    openDrawer({
      title: "Add an institution",
      component: <AddInstitutionForm onClose={closeDrawer} />,
      size: "md",
    });
  useUrlAction("add", openCreate);

  // `?tenant=<id>` opens an institution: notifications and shared links.
  const { open: openDetail } = useLinkedDrawer<TenantAdminItem>(
    "tenant",
    useTenantDetail,
    (tenant, close) => ({
      title: "Institution details",
      component: <InstitutionDetailDrawer tenant={tenant} onClose={close} />,
      size: "md",
    }),
  );

  const closeSuspend = () => {
    setSuspending(null);
    setReason("");
  };

  const confirmSuspend = () => {
    if (!suspending) return;
    suspendTenant.mutate(
      { id: suspending.id, reason: reason.trim() || undefined },
      { onSuccess: closeSuspend },
    );
  };

  const columns: Column<TenantAdminItem>[] = [
    {
      key: "name",
      header: "Institution",
      cell: (t) => (
        <div className="flex min-w-0 flex-col">
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate font-medium text-gray-900">{t.name}</span>
            {t.type === "INTERNAL" && (
              <span
                title="SecureStore's own operation"
                className="inline-flex shrink-0 items-center gap-1 rounded-md bg-brand-50 px-1.5 py-0.5 text-xs font-medium text-brand-700"
              >
                <ShieldTick size={12} color={brand[700]} />
                Internal
              </span>
            )}
          </span>
          <span className="truncate text-xs text-gray-500">{t.slug}</span>
        </div>
      ),
    },
    {
      key: "warehouses",
      header: "Warehouses",
      align: "right",
      cell: (t) => t.warehouseCount.toLocaleString(),
    },
    {
      key: "managers",
      header: "Managers",
      align: "right",
      hideOnMobile: true,
      cell: (t) => t.managerCount.toLocaleString(),
    },
    {
      key: "clients",
      header: "Clients",
      align: "right",
      hideOnMobile: true,
      cell: (t) => t.clientCount.toLocaleString(),
    },
    {
      key: "onboarded",
      header: "Onboarded",
      hideOnMobile: true,
      cell: (t) => (
        <span className="text-gray-500">{formatDate(t.createdAt)}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (t) => <StatusBadge status={t.status} />,
    },
    {
      key: "actions",
      header: (
        // `relative` keeps the absolutely-positioned sr-only label inside
        // the table's scroll box so it can't widen the page.
        <span className="relative">
          <span className="sr-only">Actions</span>
        </span>
      ),
      align: "right",
      // `relative` contains the sr-only header so it can't widen the page.
      className: "relative w-12",
      cell: (t) => (
        <div onClick={(e) => e.stopPropagation()} className="inline-flex">
          <RowMenu
            items={[
              {
                label: "View details",
                icon: <Buildings2 size={16} color={gray[500]} />,
                onClick: () => openDetail(t),
              },
              // Suspension is the commercial lever against a licensee —
              // never pointed at our own operation.
              ...(t.type === "INTERNAL"
                ? [
                    {
                      label: "Internal, cannot suspend",
                      icon: <Slash size={16} color={gray[400]} />,
                      disabled: true,
                      onClick: () => undefined,
                    },
                  ]
                : [
                    t.status === "ACTIVE"
                      ? {
                          label: "Suspend organisation",
                          icon: (
                            <Slash size={16} color={semantic.danger[700]} />
                          ),
                          danger: true,
                          onClick: () => setSuspending(t),
                        }
                      : {
                          label: "Reactivate",
                          icon: (
                            <TickCircle
                              size={16}
                              color={semantic.success[700]}
                            />
                          ),
                          onClick: () => reactivateTenant.mutate(t.id),
                        },
                  ]),
            ]}
          />
        </div>
      ),
    },
  ];

  const hasFilters = tab !== "ALL" || search.trim() !== "";

  return (
    <Page>
      <PageHeader
        eyebrow="Platform"
        title="Institutions"
        description="Collateral-management businesses operating on SecureStore. Onboard a new one, or drill into its warehouses and managers."
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={openCreate}
            leftSection={<Add size={16} color="#fff" />}
          >
            Add institution
          </Button>
        }
      />

      <section className="flex flex-col gap-3">
        <Toolbar
          actions={
            <PillTabs
              layoutId="institutions-status-tabs"
              tabs={[
                { key: "ALL" as StatusTab, label: "All" },
                { key: "ACTIVE" as StatusTab, label: "Active" },
                { key: "SUSPENDED" as StatusTab, label: "Suspended" },
              ]}
              active={tab}
              onChange={(v) => {
                setTab(v);
                setPage(1);
              }}
            />
          }
        >
          <SearchField
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search institutions"
          />
        </Toolbar>

        <DataTable
          columns={columns}
          rows={tenantsQuery.data?.items}
          getRowId={(t) => t.id}
          loading={tenantsQuery.isLoading}
          error={tenantsQuery.isError}
          onRetry={() => tenantsQuery.refetch()}
          onRowClick={openDetail}
          minWidth={560}
          empty={
            hasFilters
              ? {
                  title: "No institutions match these filters",
                  description: "Try a different status or search.",
                }
              : {
                  title: "No institutions yet",
                  description:
                    "Onboard a collateral manager to get them operating on the platform.",
                  action: (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={openCreate}
                      leftSection={<Add size={14} color="#fff" />}
                    >
                      Add institution
                    </Button>
                  ),
                }
          }
          pagination={{
            page,
            totalPages: tenantsQuery.data?.totalPages ?? 1,
            total: tenantsQuery.data?.total,
            onChange: setPage,
          }}
        />
      </section>

      {/* Suspend confirmation */}
      <Modal
        opened={Boolean(suspending)}
        onClose={closeSuspend}
        centered
        radius="lg"
        size="md"
        title={
          <span className="text-base font-semibold text-gray-900">
            Suspend institution
          </span>
        }
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-gray-500">
            Suspending{" "}
            <span className="font-medium text-gray-900">
              {suspending?.name}
            </span>{" "}
            is the commercial lever. Use it when the organisation is
            delinquent, not to remove one person.
          </p>
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 text-sm">
            <li className="flex items-start gap-2 px-3.5 py-2.5">
              <Slash
                size={16}
                color={semantic.danger[700]}
                className="mt-0.5 shrink-0"
              />
              <span className="text-gray-600">
                Their admins and warehouse managers can&apos;t sign in.
              </span>
            </li>
            <li className="flex items-start gap-2 px-3.5 py-2.5">
              <TickCircle
                size={16}
                color={semantic.success[700]}
                className="mt-0.5 shrink-0"
              />
              <span className="text-gray-600">
                Their clients keep access, because the commodities are their
                property. Financiers keep visibility of their liens.
              </span>
            </li>
          </ul>
          <p className="text-xs text-gray-500">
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
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="default"
              onClick={closeSuspend}
              disabled={suspendTenant.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={confirmSuspend}
              loading={suspendTenant.isPending}
            >
              Suspend
            </Button>
          </div>
        </div>
      </Modal>
    </Page>
  );
};
