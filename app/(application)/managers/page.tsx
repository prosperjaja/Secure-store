"use client";

import { useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { Add } from "iconsax-reactjs";

import { ManagersOverviewCards } from "@/src/components/managers/overview-cards";
import { ManagersTable } from "@/src/components/managers/managers-table";
import { Button } from "@/src/components/ui/mantine/button";
import { Page, PageHeader, Toolbar } from "@/src/components/ui/page";
import {
  ClearFilters,
  FilterMenu,
  SearchField,
} from "@/src/components/ui/filters";
import { useDrawerContext } from "@/src/components/providers/drawer-provider";
import { AddManagerForm } from "@/src/components/managers/add-manager/add-manager-form";
import { ManagerCredentialsModal } from "@/src/components/managers/manager-credentials-modal";
import {
  Manager,
  ManagerCredentials,
  ManagerStatus,
  managerFullName,
} from "@/src/api/types/managers";
import { useManagers } from "@/src/hooks/managers/use-managers";
import { useUrlAction } from "@/src/hooks/use-url-action";

const STATUS_OPTIONS: { value: "" | ManagerStatus; label: string }[] = [
  { value: "", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "SUSPENDED", label: "Suspended" },
  { value: "DEACTIVATED", label: "Deactivated" },
];

const PAGE_LIMIT = 10;

export default function ManagersPage() {
  const { openDrawer, closeDrawer } = useDrawerContext();

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [status, setStatus] = useState<"" | ManagerStatus>("");
  const [page, setPage] = useState(1);

  const [credentials, setCredentials] = useState<ManagerCredentials | null>(
    null
  );
  const [credentialManager, setCredentialManager] = useState<Manager | null>(
    null
  );

  const params = useMemo(
    () => ({
      ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
      ...(status ? { status } : {}),
      page,
      limit: PAGE_LIMIT,
    }),
    [debouncedSearch, status, page]
  );

  const managers = useManagers(params);
  const items = managers.data?.items ?? [];
  const meta = managers.data?.meta;
  const stats = managers.data?.stats;

  const hasActiveFilters = Boolean(debouncedSearch.trim()) || status !== "";
  // Backend sometimes returns only `total` + `limit`; derive totalPages so
  // the pagination control still shows when there's more than one page.
  const totalPages =
    meta?.totalPages ??
    (typeof meta?.total === "number" && meta.total > 0
      ? Math.max(1, Math.ceil(meta.total / PAGE_LIMIT))
      : 1);

  const resetFilters = () => {
    setSearch("");
    setStatus("");
    setPage(1);
  };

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
  useUrlAction("add", handleAddNewManager);

  return (
    <Page>
      <PageHeader
        eyebrow="Tenant team"
        title="Managers"
        description="Add warehouse managers, assign them to warehouses and control what they can do."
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

      <ManagersOverviewCards stats={stats} isLoading={managers.isLoading} />

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-base font-semibold tracking-tight text-gray-900">
            All managers
          </h2>
          {typeof meta?.total === "number" && (
            <span className="text-sm text-gray-500 tabular-nums">
              {meta.total.toLocaleString()}
            </span>
          )}
        </div>

        <Toolbar
          actions={
            <>
              <FilterMenu
                label="Status"
                options={STATUS_OPTIONS}
                value={status}
                onChange={(v) => {
                  setStatus(v as "" | ManagerStatus);
                  setPage(1);
                }}
              />
              {hasActiveFilters && <ClearFilters onClick={resetFilters} />}
            </>
          }
        >
          <SearchField
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search by name, code or email"
            className="sm:w-80"
          />
        </Toolbar>

        <ManagersTable
          managers={items}
          isLoading={managers.isLoading}
          isError={managers.isError}
          onRetry={() => managers.refetch()}
          page={page}
          totalPages={totalPages}
          total={meta?.total}
          onPageChange={setPage}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={resetFilters}
          onAdd={handleAddNewManager}
        />
      </section>

      {/* Sign-in details, and where the link to set a password went */}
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
}
