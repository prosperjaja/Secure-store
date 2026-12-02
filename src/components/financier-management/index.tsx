"use client";

import { useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { Add, InfoCircle } from "iconsax-reactjs";

import {
  FinancierOrgAdminItem,
  FinancierOrgStatus,
  WarehouseLinkStatus,
} from "@/src/api/types/collateral";
import { LIST_PAGE_SIZE } from "@/src/api/types/common";
import { useAdminFinanciers } from "@/src/hooks/admin-financiers/use-admin-financiers";
import { useAdminWarehouseLinks } from "@/src/hooks/admin-financiers/use-admin-warehouse-links";
import { useDrawerContext } from "@/src/components/providers/drawer-provider";
import { useAuth } from "@/src/contexts/auth-context";
import { useUrlParam } from "@/src/hooks/use-url-param";
import { UserRole } from "@/src/types/auth";
import { Notice, PillTabs } from "../shared/collateral-ui";
import { Button } from "../ui/mantine/button";
import { Page, PageHeader, Toolbar } from "../ui/page";
import { ClearFilters, FilterMenu, SearchField } from "../ui/filters";
import { semantic } from "../ui/tokens";
import { AddFinancierForm } from "./add-financier-form";
import { FinanciersTable } from "./financiers-table";
import {
  OnboardingRequest,
  OnboardingRequestsTable,
} from "./onboarding-requests-table";
import { useUrlAction } from "@/src/hooks/use-url-action";

type TopTab = "financiers" | "onboarding";

const FINANCIER_STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "SUSPENDED", label: "Suspended" },
  { value: "OFFBOARDED", label: "Offboarded" },
];

/** Link statuses the endpoint filters on; "" (all) maps to no filter. */
const LINK_STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "PENDING", label: "Awaiting review" },
  { value: "ACTIVE", label: "Active" },
  { value: "OFFBOARDED", label: "Offboarded or rejected" },
];

export const FinancierManagement = () => {
  const { openDrawer, closeDrawer } = useDrawerContext();
  const { user } = useAuth();
  /*
   * Onboarding a financial institution is a platform-level commercial
   * relationship (and SecureStore's licensing revenue), so only the Global
   * Admin creates or offboards one. A Tenant Admin still sees the register
   * (they need to know who can finance their clients) and approves or
   * rejects warehouse links, since a warehouse is a subset of their tenant.
   * The Global Admin follows every organisation's requests read-only: the
   * backend refuses its decisions (decision D-7).
   */
  const isGlobalAdmin = user?.role === UserRole.GLOBAL_ADMIN;
  // `?tab=onboarding` opens the warehouse-link requests (notifications).
  const [tabParam, setTabParam] = useUrlParam("tab");
  const topTab: TopTab = tabParam === "onboarding" ? "onboarding" : "financiers";
  const setTopTab = (next: TopTab) =>
    setTabParam(next === "onboarding" ? next : null, { replace: true });
  const [linkStatus, setLinkStatus] = useState<WarehouseLinkStatus | "ALL">(
    "PENDING",
  );
  const [financierStatus, setFinancierStatus] = useState("");
  const [search, setSearch] = useState("");

  const [financierPage, setFinancierPage] = useState(1);
  const [linkPage, setLinkPage] = useState(1);
  const [debouncedSearch] = useDebouncedValue(search.trim(), 300);

  // Banks: filtered and searched on the server, a page at a time (R-03).
  const financiersQuery = useAdminFinanciers({
    ...(financierStatus
      ? { status: financierStatus as FinancierOrgStatus }
      : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    page: financierPage,
    limit: LIST_PAGE_SIZE,
  });
  // Requests: searched and paged on the server too.
  const linksQuery = useAdminWarehouseLinks({
    ...(linkStatus === "ALL" ? {} : { status: linkStatus }),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    page: linkPage,
    limit: LIST_PAGE_SIZE,
  });

  const financiers = financiersQuery.data?.items;
  const links: OnboardingRequest[] | undefined = linksQuery.data?.items;

  const changeSearch = (value: string) => {
    setSearch(value);
    setFinancierPage(1);
    setLinkPage(1);
  };

  const openAddFinancier = () =>
    openDrawer({
      title: "Add a financier",
      component: <AddFinancierForm onClose={closeDrawer} />,
      size: "md",
    });
  // Adding a financier is the platform operator's.
  useUrlAction("add", () => {
    if (isGlobalAdmin) openAddFinancier();
  });

  const openEditFinancier = (financier: FinancierOrgAdminItem) =>
    openDrawer({
      title: "Edit financier",
      component: (
        <AddFinancierForm financier={financier} onClose={closeDrawer} />
      ),
      size: "md",
    });

  const addButton = (
    <Button
      variant="primary"
      size="md"
      onClick={openAddFinancier}
      leftSection={<Add size={16} color="#fff" />}
    >
      Add financier
    </Button>
  );

  const hasFinancierFilters = financierStatus !== "" || search !== "";
  const hasLinkFilters = linkStatus !== "PENDING" || search !== "";

  return (
    <Page>
      <PageHeader
        eyebrow={isGlobalAdmin ? "Platform" : "Collateral network"}
        title="Financiers"
        description={
          isGlobalAdmin
            ? "Financial institutions licensed to finance commodities across the platform. Onboard them here; tenants approve which of their warehouses each one may serve."
            : "Financial institutions that finance commodities stored in your warehouses. Review and approve their warehouse onboarding requests."
        }
        actions={
          topTab === "financiers" && isGlobalAdmin ? addButton : undefined
        }
      />

      <section className="flex flex-col gap-3">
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
              label: "Onboarding requests",
              count:
                linkStatus === "PENDING" ? linksQuery.data?.total : undefined,
            },
          ]}
          active={topTab}
          onChange={setTopTab}
        />

        {topTab === "financiers" ? (
          <>
            <Toolbar
              actions={
                <>
                  <FilterMenu
                    label="Status"
                    options={FINANCIER_STATUS_OPTIONS}
                    value={financierStatus}
                    onChange={(v) => {
                      setFinancierStatus(v);
                      setFinancierPage(1);
                    }}
                  />
                  {hasFinancierFilters && (
                    <ClearFilters
                      onClick={() => {
                        setFinancierStatus("");
                        changeSearch("");
                      }}
                    />
                  )}
                </>
              }
            >
              <SearchField
                value={search}
                onChange={changeSearch}
                placeholder="Search name or license number"
              />
            </Toolbar>

            <FinanciersTable
              financiers={financiers}
              loading={financiersQuery.isLoading}
              error={financiersQuery.isError}
              onRetry={() => financiersQuery.refetch()}
              pagination={{
                page: financierPage,
                totalPages: financiersQuery.data?.totalPages ?? 1,
                total: financiersQuery.data?.total,
                onChange: setFinancierPage,
              }}
              canManage={isGlobalAdmin}
              onEdit={openEditFinancier}
              empty={
                hasFinancierFilters
                  ? {
                      title: "No financiers match these filters",
                      description: "Try a different status or search.",
                    }
                  : {
                      title: "No financiers yet",
                      description: isGlobalAdmin
                        ? "Onboard a financial institution so clients can pledge their receipts for financing."
                        : "Once the platform operator onboards a financial institution, it will appear here.",
                      action: isGlobalAdmin ? addButton : undefined,
                    }
              }
            />
          </>
        ) : (
          <>
            <Toolbar
              actions={
                <>
                  <FilterMenu
                    label="Status"
                    options={LINK_STATUS_OPTIONS}
                    value={linkStatus === "ALL" ? "" : linkStatus}
                    onChange={(v) => {
                      setLinkStatus(
                        v === "" ? "ALL" : (v as WarehouseLinkStatus),
                      );
                      setLinkPage(1);
                    }}
                  />
                  {hasLinkFilters && (
                    <ClearFilters
                      onClick={() => {
                        setLinkStatus("PENDING");
                        setLinkPage(1);
                        changeSearch("");
                      }}
                    />
                  )}
                </>
              }
            >
              <SearchField
                value={search}
                onChange={changeSearch}
                placeholder="Search financier or warehouse"
                className={isGlobalAdmin ? "sm:w-96" : undefined}
              />
            </Toolbar>

            {isGlobalAdmin && (
              <Notice
                tone="info"
                icon={<InfoCircle size={16} color={semantic.info[700]} />}
                title="Each organisation decides its own requests"
              >
                You can follow every request here. Approving or rejecting one
                is up to the admins of the organisation that runs the
                warehouse.
              </Notice>
            )}

            <OnboardingRequestsTable
              links={links}
              loading={linksQuery.isLoading}
              error={linksQuery.isError}
              onRetry={() => linksQuery.refetch()}
              pagination={{
                page: linkPage,
                totalPages: linksQuery.data?.totalPages ?? 1,
                total: linksQuery.data?.total,
                onChange: setLinkPage,
              }}
              canDecide={!isGlobalAdmin}
              showOrganisation={isGlobalAdmin}
              empty={
                search
                  ? {
                      title: "No requests match your search",
                      description: isGlobalAdmin
                        ? "Try a different financier, warehouse or organisation."
                        : "Try a different financier or warehouse.",
                    }
                  : {
                      title:
                        linkStatus === "PENDING"
                          ? "No requests awaiting review"
                          : "Nothing in this view",
                      description: isGlobalAdmin
                        ? "Financier requests to work with any organisation's warehouses appear here."
                        : "Financier requests to onboard your warehouses appear here for approval.",
                    }
              }
            />
          </>
        )}
      </section>
    </Page>
  );
};
