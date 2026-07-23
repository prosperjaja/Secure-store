"use client";

import { useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { Building, Buildings2 } from "iconsax-reactjs";

import { NetworkWarehouseItem } from "@/src/api/types/admin-global";
import { useNetworkWarehouses } from "@/src/hooks/admin-global/use-platform";
import { useDrawerContext } from "../providers/drawer-provider";
import { WarehouseDetailDrawer } from "./warehouse-detail-drawer";
import {
  ListState,
  PILL,
  PageHeader,
  SearchInput,
  StatusPill,
  TableShell,
  cellClass,
  cellMuted,
  rowClass,
} from "../shared/collateral-ui";

const naira = (v?: string | null) => {
  const n = Number(v);
  if (v == null || Number.isNaN(n)) return "—";
  if (n >= 1_000_000_000) return `₦${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`;
  return `₦${n.toLocaleString()}`;
};

const statusPill = (status?: string) => {
  const s = (status ?? "").toUpperCase();
  if (s === "ACTIVE") return PILL.green("Active");
  if (s === "MAINTENANCE") return PILL.amber("Maintenance");
  if (s === "INACTIVE") return PILL.gray("Inactive");
  return PILL.gray(s ? s.charAt(0) + s.slice(1).toLowerCase() : "—");
};

/** Utilisation meter — magnitude, so a single-hue sequential fill. */
const Utilisation = ({ pct }: { pct?: number | null }) => {
  if (typeof pct !== "number") return <span className="text-[#98A2B3]">—</span>;
  const v = Math.min(100, Math.max(0, pct));
  const tone =
    v >= 90 ? "#B54708" : v >= 70 ? "#5925DC" : "#0E9384";
  return (
    <div className="flex items-center gap-2 min-w-[120px]">
      <span className="h-1.5 flex-1 rounded-full bg-[#F2F4F7] overflow-hidden">
        <span
          className="block h-full rounded-full transition-all"
          style={{ width: `${v}%`, backgroundColor: tone }}
        />
      </span>
      <span className="text-xs font-semibold tabular-nums text-[#475467] w-9 text-right">
        {Math.round(v)}%
      </span>
    </div>
  );
};

/**
 * Global Admin › Warehouses. Every facility on the platform, across all
 * tenants — the operator's view of where stock and collateral actually sit.
 */
export const NetworkWarehouses = () => {
  const { openDrawer, closeDrawer } = useDrawerContext();
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);

  const openDetail = (warehouse: NetworkWarehouseItem) =>
    openDrawer({
      component: (
        <WarehouseDetailDrawer warehouse={warehouse} onClose={closeDrawer} />
      ),
      size: "45%",
    });

  const params = useMemo(
    () => (debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
    [debouncedSearch],
  );

  const query = useNetworkWarehouses(params);
  const warehouses = query.data?.items ?? [];

  return (
    <div className="relative flex-1 flex flex-col overflow-auto">
      <div className="relative z-10 flex flex-col gap-5 p-6">
        <PageHeader
          eyebrow="Platform"
          title="Warehouses"
          subtitle="Every facility across every institution — capacity, utilisation, and the value of collateral held inside."
          icon={<Building size={20} color="#fff" variant="Bold" />}
          actions={
            typeof query.data?.total === "number" ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white/10 border border-white/20 backdrop-blur text-white">
                <span className="font-bold tabular-nums">
                  {query.data.total.toLocaleString()}
                </span>
                total
              </span>
            ) : undefined
          }
        />

        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by warehouse, code, location or institution…"
          className="w-full sm:w-96"
        />

        <ListState
          loading={query.isLoading}
          error={query.isError}
          empty={warehouses.length === 0}
          emptyTitle="No warehouses found"
          emptyMessage="Facilities appear here once institutions register them."
          emptyIcon={<Building size={22} color="#5925DC" variant="Bold" />}
          onRetry={() => query.refetch()}
        />

        {!query.isLoading && !query.isError && warehouses.length > 0 && (
          <TableShell
            minWidth={1040}
            headers={[
              "Warehouse",
              "Institution",
              "Utilisation",
              "Stored value",
              "Under lien",
              "Clients",
              "Status",
            ]}
          >
            {warehouses.map((w) => (
              <tr
                key={w.id}
                onClick={() => openDetail(w)}
                className={`${rowClass} cursor-pointer`}
              >
                <td className={cellClass}>
                  <div className="flex items-center gap-3 group">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#EFF8FF] border border-[#B2DDFF] flex-shrink-0">
                      <Building size={16} color="#175CD3" variant="Bold" />
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="font-semibold text-[#101828] truncate group-hover:text-[#175CD3] transition-colors">
                        {w.name}
                      </span>
                      <span className="text-xs text-[#98A2B3] truncate">
                        {[w.code, w.location].filter(Boolean).join(" · ") ||
                          "—"}
                      </span>
                    </div>
                  </div>
                </td>
                <td className={cellClass}>
                  <span className="inline-flex items-center gap-1.5">
                    <Buildings2 size={14} color="#98A2B3" />
                    <span className="truncate">{w.tenantName}</span>
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <Utilisation pct={w.utilisationPct} />
                </td>
                <td className={`${cellClass} font-semibold tabular-nums`}>
                  {naira(w.storedValue)}
                </td>
                <td className={`${cellClass} tabular-nums`}>
                  {naira(w.lienedValue)}
                </td>
                <td className={`${cellMuted} tabular-nums`}>
                  {w.clientCount ?? "—"}
                </td>
                <td className="py-3.5 px-4">
                  <StatusPill style={statusPill(w.status)} />
                </td>
              </tr>
            ))}
          </TableShell>
        )}
      </div>
    </div>
  );
};
