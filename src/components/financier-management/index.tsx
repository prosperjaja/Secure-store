"use client";

import { useState } from "react";
import { Add, Bank, Buildings2 } from "iconsax-reactjs";

import {
  FinancierOrgAdminItem,
  WarehouseLinkStatus,
} from "@/src/api/types/collateral";
import { useAdminFinanciers } from "@/src/hooks/admin-financiers/use-admin-financiers";
import { useAdminWarehouseLinks } from "@/src/hooks/admin-financiers/use-admin-warehouse-links";
import { useDrawerContext } from "@/src/components/providers/drawer-provider";
import { useAuth } from "@/src/contexts/auth-context";
import { UserRole } from "@/src/types/auth";
import {
  ActionButton,
  ListState,
  PageHeader,
  PillTabs,
} from "../shared/collateral-ui";
import { AddFinancierForm } from "./add-financier-form";
import { FinanciersTable } from "./financiers-table";
import { OnboardingRequestsTable } from "./onboarding-requests-table";

type TopTab = "financiers" | "onboarding";

export const FinancierManagement = () => {
  const { openDrawer, closeDrawer } = useDrawerContext();
  const { user } = useAuth();
  /*
   * Onboarding a financial institution is a platform-level commercial
   * relationship (and SecureStore's licensing revenue), so only the Global
   * Admin creates or offboards one. A Tenant Admin still sees the register
   * — they need to know who can finance their clients — and still approves
   * warehouse links, since a warehouse is a subset of their tenant.
   */
  const isGlobalAdmin = user?.role === UserRole.GLOBAL_ADMIN;
  const [topTab, setTopTab] = useState<TopTab>("financiers");
  const [linkStatus, setLinkStatus] = useState<WarehouseLinkStatus | "ALL">(
    "PENDING",
  );

  const financiersQuery = useAdminFinanciers();
  const linksQuery = useAdminWarehouseLinks(
    linkStatus === "ALL" ? undefined : linkStatus,
  );

  const financiers = financiersQuery.data?.items ?? [];
  const links = linksQuery.data?.items ?? [];

  const openAddFinancier = () =>
    openDrawer({
      component: <AddFinancierForm onClose={closeDrawer} />,
      size: "45%",
    });

  const openEditFinancier = (financier: FinancierOrgAdminItem) =>
    openDrawer({
      component: (
        <AddFinancierForm financier={financier} onClose={closeDrawer} />
      ),
      size: "45%",
    });

  return (
    <div className="flex flex-col h-full p-6 gap-6 overflow-auto bg-[#F9FAFB]">
      <PageHeader
        eyebrow="Collateral network"
        title="Financiers"
        subtitle={
          isGlobalAdmin
            ? "Financial institutions licensed to finance commodities across the platform. Onboard them here; tenants approve which of their warehouses each one may serve."
            : "Financial institutions that finance commodities stored in your warehouses — review and approve their warehouse onboarding requests."
        }
        icon={<Bank size={20} color="#fff" variant="Bold" />}
        actions={
          topTab === "financiers" && isGlobalAdmin ? (
            <ActionButton
              variant="primary"
              onClick={openAddFinancier}
              className="!bg-white !bg-none !text-[#3850d9] !shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)] hover:!bg-white/95"
            >
              <Add size={16} color="#3850d9" />
              Add Financier
            </ActionButton>
          ) : undefined
        }
      />

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <PillTabs
          layoutId="financier-mgmt-top-tabs"
          tabs={[
            {
              key: "financiers" as TopTab,
              label: "Financiers",
              count: financiersQuery.data?.total,
            },
            {
              key: "onboarding" as TopTab,
              label: "Onboarding Requests",
              count:
                linkStatus === "PENDING" ? linksQuery.data?.total : undefined,
            },
          ]}
          active={topTab}
          onChange={setTopTab}
        />

        {topTab === "onboarding" && (
          <PillTabs
            layoutId="financier-mgmt-link-status"
            tabs={[
              { key: "PENDING" as const, label: "Awaiting Review" },
              { key: "ACTIVE" as const, label: "Active" },
              { key: "OFFBOARDED" as const, label: "Offboarded / Rejected" },
              { key: "ALL" as const, label: "All" },
            ]}
            active={linkStatus}
            onChange={setLinkStatus}
          />
        )}
      </div>

      {topTab === "financiers" ? (
        <>
          <ListState
            loading={financiersQuery.isLoading}
            error={financiersQuery.isError}
            empty={financiers.length === 0}
            emptyTitle="No financiers yet"
            emptyMessage={
              isGlobalAdmin
                ? "Onboard a financial institution so clients can pledge their receipts for financing."
                : "Once the platform operator onboards a financial institution, it will appear here."
            }
            emptyIcon={<Bank size={22} color="#4A3AFF" variant="Bold" />}
            emptyAction={
              isGlobalAdmin ? (
                <ActionButton
                  variant="primary"
                  size="sm"
                  onClick={openAddFinancier}
                >
                  <Add size={14} color="#fff" />
                  Add Financier
                </ActionButton>
              ) : undefined
            }
            onRetry={() => financiersQuery.refetch()}
          />
          {!financiersQuery.isLoading &&
          !financiersQuery.isError &&
          financiers.length > 0 ? (
            <FinanciersTable
              financiers={financiers}
              canManage={isGlobalAdmin}
              onEdit={openEditFinancier}
            />
          ) : null}
        </>
      ) : (
        <>
          <ListState
            loading={linksQuery.isLoading}
            error={linksQuery.isError}
            empty={links.length === 0}
            emptyTitle="Nothing in this view"
            emptyMessage="Financier requests to onboard your warehouses will appear here for approval."
            emptyIcon={<Buildings2 size={22} color="#4A3AFF" variant="Bold" />}
            onRetry={() => linksQuery.refetch()}
          />
          {!linksQuery.isLoading && !linksQuery.isError && links.length > 0 ? (
            <OnboardingRequestsTable links={links} />
          ) : null}
        </>
      )}
    </div>
  );
};
