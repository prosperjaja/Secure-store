"use client";

import { useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { Add, ArrowRight2 } from "iconsax-reactjs";
import { useRouter } from "next/navigation";

import { useManagers } from "../../hooks/managers/use-managers";
import {
  Manager,
  ManagerCredentials,
  managerFullName,
} from "../../api/types/managers";
import { useAuth } from "../../contexts/auth-context";
import { formatGreeting } from "../../lib/greeting";
import { useDrawerContext } from "../providers/drawer-provider";
import { AddManagerForm } from "../managers/add-manager/add-manager-form";
import { ManagerCredentialsModal } from "../managers/manager-credentials-modal";
import { Button } from "../ui/mantine/button";
import { Page, PageHeader, Toolbar } from "../ui/page";
import { SearchField } from "../ui/filters";
import { gray } from "../ui/tokens";

import { AssignedManagersTable } from "./assigned-managers-table";
import { RecentActivities } from "./recent-activities";
import { TenantAdminKpis } from "./tenant-admin-kpis";
import { PendingApprovalsCard } from "./pending-approvals-card";
import { CommodityMovementCard } from "./commodity-movement-card";
import { WarehouseCapacityCard } from "./warehouse-capacity-card";
import { ReceiptStatusDonut } from "./receipt-status-donut";
import { StorageDistributionCard } from "./storage-distribution-card";
import { OrganisationSetupCard } from "./organisation-setup-card";

const RECENT_MANAGERS_LIMIT = 10;

const todayLong = (date: Date) =>
  date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/**
 * Tenant-admin home.
 *
 *   1. Header — greeting, date, "Add manager".
 *   2. KPI band — clients, stored commodity, under lien, pending withdrawals.
 *   3. Pending approvals — the TA's main job, so it sits right under the KPIs.
 *   4. Movement chart (deposits vs withdrawals).
 *   5. Warehouse capacity + receipt status.
 *   6. Storage distribution + recent transactions.
 *   7. Recent managers.
 */
export const TenantAdminDashboard = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { openDrawer, closeDrawer } = useDrawerContext();

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);

  // Sign-in details after a manager is added, and where their link went.
  const [credentials, setCredentials] = useState<ManagerCredentials | null>(
    null
  );
  const [credentialManager, setCredentialManager] = useState<Manager | null>(
    null
  );

  const params = useMemo(
    () => ({
      ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
      page: 1,
      limit: RECENT_MANAGERS_LIMIT,
    }),
    [debouncedSearch]
  );

  const managers = useManagers(params);
  const items = managers.data?.items ?? [];

  const handleAddNewManager = () => {
    openDrawer({
      title: "Add a manager",
      component: (
        <AddManagerForm
          onClose={closeDrawer}
          onCreated={(manager, creds) => {
            closeDrawer();
            setCredentialManager(manager ?? null);
            setCredentials(creds);
          }}
        />
      ),
      size: "lg",
    });
  };

  const handleSeeAll = () => router.push("/managers");
  const today = new Date();

  return (
    <Page>
      <PageHeader
        eyebrow="Tenant admin"
        title={formatGreeting(user?.firstName, today)}
        description={`${todayLong(
          today
        )} · Review pending approvals and keep an eye on every warehouse.`}
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={handleAddNewManager}
            leftSection={<Add size={16} color="#fff" />}
          >
            Add manager
          </Button>
        }
      />

      {/* Until the organisation is ready for its first deposit. */}
      <OrganisationSetupCard />

      <TenantAdminKpis />

      <PendingApprovalsCard />

      <CommodityMovementCard />

      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <WarehouseCapacityCard />
        </div>
        <div className="min-w-0 lg:col-span-4">
          <ReceiptStatusDonut />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
        <StorageDistributionCard />
        <RecentActivities />
      </div>

      <section className="flex flex-col gap-3">
        <Toolbar
          actions={
            <>
              <SearchField
                value={search}
                onChange={setSearch}
                placeholder="Search managers"
              />
              <Button
                variant="default"
                onClick={handleSeeAll}
                rightSection={<ArrowRight2 size={14} color={gray[600]} />}
              >
                See all
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-0.5">
            <h2 className="text-base font-semibold tracking-tight text-gray-900">
              Recent managers
            </h2>
            <p className="text-sm text-gray-500">
              The latest {RECENT_MANAGERS_LIMIT} managers added to your
              warehouses.
            </p>
          </div>
        </Toolbar>

        <AssignedManagersTable
          managers={items}
          isLoading={managers.isLoading}
          isError={managers.isError}
          onRetry={() => managers.refetch()}
          onSeeAll={handleSeeAll}
          searching={Boolean(debouncedSearch.trim())}
        />
      </section>

      <ManagerCredentialsModal
        opened={Boolean(credentials)}
        managerName={
          credentialManager ? managerFullName(credentialManager) : null
        }
        credentials={credentials}
        context="create"
        onClose={() => {
          setCredentials(null);
          setCredentialManager(null);
        }}
      />
    </Page>
  );
};
