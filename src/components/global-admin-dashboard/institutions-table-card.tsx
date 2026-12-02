"use client";

import { useRouter } from "next/navigation";
import { ShieldTick } from "iconsax-reactjs";

import { TenantAdminItem } from "@/src/api/types/admin-global";
import { useTenants } from "@/src/hooks/admin-global/use-tenants";
import { useDrawerContext } from "../providers/drawer-provider";
import { InstitutionDetailDrawer } from "../institutions/institution-detail-drawer";
import { Column, DataTable } from "../ui/data-table";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { brand } from "../ui/tokens";

const columns: Column<TenantAdminItem>[] = [
  {
    key: "name",
    header: "Institution",
    className: "whitespace-nowrap",
    cell: (t) => (
      <span className="inline-flex min-w-0 items-center gap-1.5">
        <span className="truncate font-medium text-gray-900">{t.name}</span>
        {t.type === "INTERNAL" && (
          <ShieldTick
            size={14}
            color={brand[700]}
            aria-label="SecureStore-operated"
          />
        )}
      </span>
    ),
  },
  {
    key: "warehouses",
    header: "Warehouses",
    align: "right",
    cell: (t) => t.warehouseCount.toLocaleString(),
  },
  {
    key: "clients",
    header: "Clients",
    align: "right",
    hideOnMobile: true,
    cell: (t) => t.clientCount.toLocaleString(),
  },
  {
    key: "status",
    header: "Status",
    align: "right",
    cell: (t) => <StatusBadge status={t.status} />,
  },
];

/**
 * Institutions at a glance on the GA dashboard — who's on the platform,
 * how big they are, and whether anyone is suspended. Rows open the same
 * drill-down as the Institutions page.
 */
export const InstitutionsTableCard = () => {
  const router = useRouter();
  const { openDrawer, closeDrawer } = useDrawerContext();
  // Ten is the dashboard's ceiling — the full register lives on its own page.
  const query = useTenants({ limit: 10 });

  const tenants = query.data?.items ?? [];
  const total = query.data?.total ?? tenants.length;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold tracking-tight text-gray-900">
            Institutions
          </h2>
          <p className="text-sm text-gray-500">
            {total > tenants.length
              ? `Showing ${tenants.length} of ${total} collateral managers.`
              : "Collateral managers operating on the platform."}
          </p>
        </div>
        <Button
          variant="subtle"
          size="sm"
          onClick={() => router.push("/institutions")}
        >
          View all
        </Button>
      </div>

      <DataTable
        columns={columns}
        rows={tenants}
        getRowId={(t) => t.id}
        loading={query.isLoading}
        error={query.isError}
        onRetry={() => query.refetch()}
        skeletonRows={5}
        minWidth={340}
        onRowClick={(t) =>
          openDrawer({
            title: "Institution details",
            component: (
              <InstitutionDetailDrawer tenant={t} onClose={closeDrawer} />
            ),
            size: "md",
          })
        }
        empty={{
          title: "No institutions yet",
          description:
            "Onboard a collateral manager and they'll appear here with their warehouses and clients.",
          action: (
            <Button
              variant="primary"
              size="sm"
              onClick={() => router.push("/institutions")}
            >
              Go to institutions
            </Button>
          ),
        }}
      />
    </section>
  );
};
