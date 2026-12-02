"use client";

import { useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";

import { NetworkWarehouseItem } from "@/src/api/types/admin-global";
import { useNetworkWarehouses } from "@/src/hooks/admin-global/use-platform";
import { useDrawerContext } from "../providers/drawer-provider";
import { formatNaira } from "../financier-dashboard/money";
import { Column, DataTable } from "../ui/data-table";
import { SearchField } from "../ui/filters";
import { Page, PageHeader, Toolbar } from "../ui/page";
import { StatusBadge } from "../ui/status-badge";
import { WarehouseDetailDrawer } from "./warehouse-detail-drawer";

/** Utilisation meter — magnitude, so a single-hue fill; amber only when
 *  the facility is nearly full. */
const Utilisation = ({ pct }: { pct?: number | null }) => {
  if (typeof pct !== "number") return <span className="text-gray-400">—</span>;
  const v = Math.min(100, Math.max(0, pct));
  return (
    <div className="flex min-w-[120px] items-center gap-2">
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
        <span
          className={`block h-full rounded-full ${v >= 90 ? "bg-warning-500" : "bg-brand-600"}`}
          style={{ width: `${v}%` }}
        />
      </span>
      <span className="w-9 text-right text-xs text-gray-600 tabular-nums">
        {Math.round(v)}%
      </span>
    </div>
  );
};

const columns: Column<NetworkWarehouseItem>[] = [
  {
    key: "warehouse",
    header: "Warehouse",
    cell: (w) => (
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-medium text-gray-900">{w.name}</span>
        <span className="truncate text-xs text-gray-500">
          {[w.code, w.location].filter(Boolean).join(" · ") || "—"}
        </span>
      </div>
    ),
  },
  {
    key: "institution",
    header: "Institution",
    hideOnMobile: true,
    cell: (w) => w.tenantName,
  },
  {
    key: "utilisation",
    header: "Utilisation",
    hideOnMobile: true,
    cell: (w) => <Utilisation pct={w.utilisationPct} />,
  },
  {
    key: "stored",
    header: "Stored value",
    align: "right",
    cell: (w) => (
      <span className="font-medium text-gray-900">
        {formatNaira(w.storedValue)}
      </span>
    ),
  },
  {
    key: "liened",
    header: "Under lien",
    align: "right",
    cell: (w) => formatNaira(w.lienedValue),
  },
  {
    key: "clients",
    header: "Clients",
    align: "right",
    hideOnMobile: true,
    cell: (w) => w.clientCount?.toLocaleString() ?? "—",
  },
  {
    key: "status",
    header: "Status",
    cell: (w) => <StatusBadge status={w.status} />,
  },
];

/**
 * Global Admin › Warehouses. Every facility on the platform, across all
 * tenants — the operator's view of where stock and collateral actually sit.
 */
export const NetworkWarehouses = () => {
  const { openDrawer, closeDrawer } = useDrawerContext();
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);

  const openDetail = (warehouse: NetworkWarehouseItem) =>
    openDrawer({
      title: "Warehouse details",
      component: (
        <WarehouseDetailDrawer warehouse={warehouse} onClose={closeDrawer} />
      ),
      size: "md",
    });

  const params = useMemo(
    () => ({
      ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
      ...(page > 1 ? { page } : {}),
    }),
    [debouncedSearch, page],
  );

  const query = useNetworkWarehouses(params);
  const total = query.data?.total;

  return (
    <Page>
      <PageHeader
        eyebrow="Platform"
        title="Warehouses"
        description="Every facility across every institution: capacity, utilisation and the value of collateral held inside."
      />

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-base font-semibold tracking-tight text-gray-900">
            Facilities
          </h2>
          {typeof total === "number" && (
            <span className="text-sm text-gray-500 tabular-nums">
              {total.toLocaleString()}
            </span>
          )}
        </div>

        <Toolbar>
          <SearchField
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search warehouse, code, location or institution"
            className="sm:w-96"
          />
        </Toolbar>

        <DataTable
          columns={columns}
          rows={query.data?.items}
          getRowId={(w) => w.id}
          loading={query.isLoading}
          error={query.isError}
          onRetry={() => query.refetch()}
          onRowClick={openDetail}
          minWidth={560}
          empty={
            search.trim()
              ? {
                  title: "No warehouses match your search",
                  description: "Try a different name, code or institution.",
                }
              : {
                  title: "No warehouses found",
                  description:
                    "Facilities appear here once institutions register them.",
                }
          }
          pagination={{
            page,
            totalPages: query.data?.totalPages ?? 1,
            total,
            onChange: setPage,
          }}
        />
      </section>
    </Page>
  );
};
