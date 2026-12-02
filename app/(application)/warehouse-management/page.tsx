"use client";

import { useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { Add } from "iconsax-reactjs";

import { WarehouseOverviewCards } from "@/src/components/warehouse-management/overview-cards";
import { WarehousesTable } from "@/src/components/warehouse-management/warehouses-table";
import { Button } from "@/src/components/ui/mantine/button";
import { Page, PageHeader, Toolbar } from "@/src/components/ui/page";
import {
  ClearFilters,
  FilterMenu,
  SearchField,
} from "@/src/components/ui/filters";
import { useDrawerContext } from "@/src/components/providers/drawer-provider";
import { AddWarehouseForm } from "@/src/components/warehouse-management/add-warehouse/add-warehouse-form";
import { AdminWarehouseStatus } from "@/src/api/types/admin-warehouses";
import { useAdminWarehouses } from "@/src/hooks/admin-warehouses/use-admin-warehouses";
import { FinancierWarehouses } from "@/src/components/financier-warehouses";
import { useAuth } from "@/src/contexts/auth-context";
import { UserRole } from "@/src/types/auth";
import { useUrlAction } from "@/src/hooks/use-url-action";

const STATUS_OPTIONS: { value: "" | AdminWarehouseStatus; label: string }[] = [
  { value: "", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "MAINTENANCE", label: "Maintenance" },
];

const PAGE_LIMIT = 10;

function TenantWarehouseManagement() {
  const { openDrawer, closeDrawer } = useDrawerContext();

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [status, setStatus] = useState<"" | AdminWarehouseStatus>("");
  const [page, setPage] = useState(1);

  const params = useMemo(
    () => ({
      ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
      ...(status ? { status } : {}),
      page,
      limit: PAGE_LIMIT,
    }),
    [debouncedSearch, status, page]
  );

  const warehouses = useAdminWarehouses(params);
  const items = warehouses.data?.items ?? [];
  const meta = warehouses.data?.meta;
  const stats = warehouses.data?.stats;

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

  const handleAddNewWarehouse = () => {
    openDrawer({
      title: "Add a warehouse",
      component: (
        <AddWarehouseForm
          onClose={closeDrawer}
          onCreated={() => closeDrawer()}
        />
      ),
      size: "lg",
    });
  };
  useUrlAction("add", handleAddNewWarehouse);

  return (
    <Page>
      <PageHeader
        eyebrow="Tenant network"
        title="Warehouses"
        description="Every warehouse in your network: capacity, managers and linked commodities."
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={handleAddNewWarehouse}
            leftSection={<Add size={16} color="#fff" />}
          >
            Add warehouse
          </Button>
        }
      />

      <WarehouseOverviewCards stats={stats} isLoading={warehouses.isLoading} />

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-base font-semibold tracking-tight text-gray-900">
            All warehouses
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
                  setStatus(v as "" | AdminWarehouseStatus);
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
            placeholder="Search by name, code or location"
            className="sm:w-80"
          />
        </Toolbar>

        <WarehousesTable
          warehouses={items}
          isLoading={warehouses.isLoading}
          isError={warehouses.isError}
          onRetry={() => warehouses.refetch()}
          page={page}
          totalPages={totalPages}
          total={meta?.total}
          onPageChange={setPage}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={resetFilters}
          onAdd={handleAddNewWarehouse}
        />
      </section>
    </Page>
  );
}

export default function WarehouseManagementPage() {
  const { user } = useAuth();

  if (user?.role === UserRole.FINANCIER) return <FinancierWarehouses />;
  return <TenantWarehouseManagement />;
}
