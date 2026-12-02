"use client";

import { useRouter } from "next/navigation";

import {
  Manager,
  managerAssignedWarehouses,
  managerFullName,
} from "../../api/types/managers";
import { formatDate, formatQty } from "../../lib/format";
import { PersonAvatar } from "../shared/person-avatar";
import { Column, DataTable } from "../ui/data-table";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";

type Props = {
  managers: Manager[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  page: number;
  totalPages: number;
  total?: number;
  onPageChange: (page: number) => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  onAdd: () => void;
};

const formatCapacity = (m: Manager): string => {
  const used = m.capacityUtilizedMt;
  const total = m.capacityTotalMt;
  if (!total) return "—";
  if (typeof used === "number") {
    return `${formatQty(used)} / ${formatQty(total)} MT`;
  }
  if (typeof total === "number") return `${formatQty(total)} MT`;
  return "—";
};

const warehouseSummary = (m: Manager): string => {
  const list = managerAssignedWarehouses(m);
  if (list.length === 0) return "Unassigned";
  if (list.length === 1) return list[0].name;
  return `${list[0].name} + ${list.length - 1} more`;
};

export const ManagersTable = ({
  managers,
  isLoading,
  isError,
  onRetry,
  page,
  totalPages,
  total,
  onPageChange,
  hasActiveFilters,
  onClearFilters,
  onAdd,
}: Props) => {
  const router = useRouter();

  const columns: Column<Manager>[] = [
    {
      key: "name",
      header: "Manager",
      cell: (m) => {
        const name = managerFullName(m) || "—";
        return (
          <div className="flex min-w-0 items-center gap-3">
            <PersonAvatar src={m.profilePhotoUrl} name={name} size={32} />
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-medium text-gray-900">
                {name}
              </span>
              {m.email && (
                <span className="max-w-[240px] truncate text-xs text-gray-500">
                  {m.email}
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: "code",
      header: "Code",
      hideOnMobile: true,
      cell: (m) => (
        <span className="tabular-nums text-gray-700">
          {m.managerCode ?? "—"}
        </span>
      ),
    },
    {
      key: "warehouse",
      header: "Warehouse",
      cell: (m) => warehouseSummary(m),
    },
    {
      key: "capacity",
      header: "Capacity",
      align: "right",
      hideOnMobile: true,
      cell: (m) => formatCapacity(m),
    },
    {
      key: "clients",
      header: "Clients",
      align: "right",
      cell: (m) => {
        const n = m.stats?.totalClients ?? m.totalClients;
        return typeof n === "number" ? formatQty(n) : "—";
      },
    },
    {
      key: "joined",
      header: "Joined",
      hideOnMobile: true,
      cell: (m) => formatDate(m.employmentDate ?? m.createdAt),
    },
    {
      key: "status",
      header: "Status",
      cell: (m) => <StatusBadge status={m.status} />,
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={managers}
      getRowId={(m) => m.id}
      loading={isLoading}
      error={isError}
      onRetry={onRetry}
      onRowClick={(m) => router.push(`/managers/${m.id}`)}
      minWidth={600}
      empty={
        hasActiveFilters
          ? {
              title: "No managers match your filters",
              description: "Adjust the search or status filter to see more.",
              action: (
                <Button variant="default" size="sm" onClick={onClearFilters}>
                  Clear filters
                </Button>
              ),
            }
          : {
              title: "No managers yet",
              description:
                "Add your first warehouse manager. We email them a link to set their password.",
              action: (
                <Button variant="primary" size="sm" onClick={onAdd}>
                  Add manager
                </Button>
              ),
            }
      }
      pagination={{ page, totalPages, total, onChange: onPageChange }}
    />
  );
};
