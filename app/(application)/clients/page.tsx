"use client";

import { useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { Add } from "iconsax-reactjs";

import { ClientsOverviewCards } from "@/src/components/clients-dashboard/overview-cards";
import { RegisteredClientsTable } from "@/src/components/clients-dashboard/registered-clients-table";
import { Button } from "@/src/components/ui/mantine/button";
import { Page, PageHeader, Toolbar } from "@/src/components/ui/page";
import {
  ClearFilters,
  FilterMenu,
  SearchField,
} from "@/src/components/ui/filters";
import { useDrawerContext } from "@/src/components/providers/drawer-provider";
import { RegisterClientForm } from "@/src/components/warehouse-manager-dashboard/register-client-form";
import { useWmClients } from "@/src/hooks/wm/use-wm-clients";
import { useWmClientsStats } from "@/src/hooks/wm/use-wm-clients-stats";
import { WmClient, WM_CLIENT_TYPE_OPTIONS } from "@/src/api/types/wm";
import { useUrlAction } from "@/src/hooks/use-url-action";

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "SUSPENDED", label: "Suspended" },
];

const TYPE_FILTERS = [{ value: "", label: "All" }, ...WM_CLIENT_TYPE_OPTIONS];

/** Wide on desktop, full width on phones. */
const DRAWER_SIZE = "xl";

export default function ClientsPage() {
  const { openDrawer } = useDrawerContext();

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);

  const params = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      status: status || undefined,
      type: type || undefined,
      page,
      limit: 10,
    }),
    [debouncedSearch, status, type, page]
  );

  const { data, isLoading, isError, refetch } = useWmClients(params);
  const statsQuery = useWmClientsStats();

  const handleAddClient = () => {
    openDrawer({
      withCloseButton: true,
      title: "Register a client",
      component: <RegisterClientForm />,
      size: DRAWER_SIZE,
    });
  };
  // `?action=register` (the command palette) opens the form.
  useUrlAction("register", handleAddClient);

  const handleUpdateClient = (client: WmClient) => {
    openDrawer({
      withCloseButton: true,
      title: "Edit client",
      component: <RegisterClientForm initialClient={client} />,
      size: DRAWER_SIZE,
    });
  };

  const hasFilters = status !== "" || type !== "" || search !== "";

  const resetTo = (fn: () => void) => {
    fn();
    setPage(1);
  };

  return (
    <Page>
      <PageHeader
        eyebrow="Warehouse desk"
        title="Clients"
        description="Register depositors, issue warehouse IDs and manage client profiles."
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={handleAddClient}
            leftSection={<Add size={16} color="#fff" />}
          >
            Add client
          </Button>
        }
      />

      <ClientsOverviewCards
        stats={statsQuery.data ?? data?.stats}
        loading={statsQuery.isLoading}
      />

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-base font-semibold tracking-tight text-gray-900">
            Registered clients
          </h2>
          {typeof data?.meta?.total === "number" && (
            <span className="text-sm text-gray-500 tabular-nums">
              {data.meta.total.toLocaleString()}
            </span>
          )}
        </div>

        <Toolbar
          actions={
            <>
              <FilterMenu
                label="Status"
                options={STATUS_FILTERS}
                value={status}
                onChange={(v) => resetTo(() => setStatus(v))}
              />
              <FilterMenu
                label="Type"
                options={TYPE_FILTERS}
                value={type}
                onChange={(v) => resetTo(() => setType(v))}
              />
              {hasFilters && (
                <ClearFilters
                  onClick={() =>
                    resetTo(() => {
                      setStatus("");
                      setType("");
                      setSearch("");
                    })
                  }
                />
              )}
            </>
          }
        >
          <SearchField
            value={search}
            onChange={(v) => resetTo(() => setSearch(v))}
            placeholder="Search clients"
          />
        </Toolbar>

        <RegisteredClientsTable
          clients={data?.items ?? []}
          loading={isLoading}
          error={isError}
          onRetry={() => refetch()}
          filtered={hasFilters}
          meta={data?.meta}
          page={page}
          onPageChange={setPage}
          onUpdate={handleUpdateClient}
        />
      </section>
    </Page>
  );
}
