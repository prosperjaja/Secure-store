"use client";

import { useEffect, useMemo, useState } from "react";
import { Checkbox, Modal, Skeleton } from "@mantine/core";
import { Key } from "iconsax-reactjs";

import {
  AdminWarehouse,
  AdminWarehouseStatus,
  ADMIN_WAREHOUSE_STATUS_LABELS,
} from "../../api/types/admin-warehouses";
import { MAX_PAGE_SIZE } from "../../api/types/common";
import { useAdminWarehouses } from "../../hooks/admin-warehouses/use-admin-warehouses";
import { useAssignManagerWarehouses } from "../../hooks/managers/use-manager-warehouses";
import { EmptyState } from "../shared/empty-state";
import { Notice, PillTabs } from "../shared/collateral-ui";
import { SearchField } from "../ui/filters";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { semantic } from "../ui/tokens";

type Props = {
  opened: boolean;
  onClose: () => void;
  managerId: string;
  /** Warehouse IDs already assigned — excluded from the picker. */
  alreadyAssignedIds: string[];
};

const STATUS_FILTERS: ("ALL" | AdminWarehouseStatus)[] = [
  "ALL",
  "ACTIVE",
  "INACTIVE",
  "MAINTENANCE",
];

export const AssignWarehousesModal = ({
  opened,
  onClose,
  managerId,
  alreadyAssignedIds,
}: Props) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | AdminWarehouseStatus>(
    "ACTIVE"
  );
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const params = useMemo(
    () => ({
      search: search.trim() || undefined,
      status: statusFilter === "ALL" ? undefined : statusFilter,
      limit: MAX_PAGE_SIZE,
    }),
    [search, statusFilter]
  );

  const warehouses = useAdminWarehouses(params, { enabled: opened });
  const assignMutation = useAssignManagerWarehouses(managerId);

  useEffect(() => {
    if (!opened) return;
    setSelected(new Set());
    setSearch("");
    setStatusFilter("ACTIVE");
  }, [opened]);

  const assignedSet = useMemo(
    () => new Set(alreadyAssignedIds),
    [alreadyAssignedIds]
  );
  const items = useMemo(
    () =>
      (warehouses.data?.items ?? []).filter((w) => !assignedSet.has(w.id)),
    [warehouses.data, assignedSet]
  );

  const allVisibleSelected =
    items.length > 0 && items.every((w) => selected.has(w.id));
  const someVisibleSelected =
    !allVisibleSelected && items.some((w) => selected.has(w.id));

  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAllVisible = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) items.forEach((w) => next.delete(w.id));
      else items.forEach((w) => next.add(w.id));
      return next;
    });

  const handleClose = () => {
    if (assignMutation.isPending) return;
    onClose();
  };

  const handleAssign = () => {
    if (selected.size === 0) return;
    assignMutation.mutate(
      { warehouseIds: Array.from(selected) },
      { onSuccess: () => onClose() }
    );
  };

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title=""
      withCloseButton={false}
      centered
      size="lg"
      radius="lg"
      padding={0}
      closeOnClickOutside={!assignMutation.isPending}
      closeOnEscape={!assignMutation.isPending}
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-gray-900">
            Assign warehouses
          </h2>
          <p className="text-sm text-gray-500">
            Add warehouses to this manager. Warehouses they already cover are
            hidden.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Search warehouses"
            className="sm:flex-1"
          />
          <PillTabs
            layoutId="assign-warehouses-status"
            tabs={STATUS_FILTERS.map((s) => ({
              key: s,
              label: s === "ALL" ? "All" : ADMIN_WAREHOUSE_STATUS_LABELS[s],
            }))}
            active={statusFilter}
            onChange={setStatusFilter}
          />
        </div>

        {!warehouses.isLoading && !warehouses.isError && items.length > 0 && (
          <div className="flex items-center justify-between px-1">
            <Checkbox
              size="xs"
              checked={allVisibleSelected}
              indeterminate={someVisibleSelected}
              onChange={toggleAllVisible}
              label="Select all visible"
            />
            <span className="text-xs text-gray-500 tabular-nums">
              {selected.size} selected
            </span>
          </div>
        )}

        <div className="max-h-[360px] overflow-y-auto rounded-lg border border-gray-200">
          {warehouses.isLoading ? (
            <ListSkeleton />
          ) : warehouses.isError ? (
            <EmptyState
              compact
              tone="error"
              title="Couldn't load warehouses"
              action={
                <button
                  type="button"
                  onClick={() => warehouses.refetch()}
                  className="text-sm font-medium text-brand-700 hover:underline"
                >
                  Try again
                </button>
              }
            />
          ) : items.length === 0 ? (
            <EmptyState
              compact
              title={
                alreadyAssignedIds.length > 0 &&
                (warehouses.data?.items ?? []).length > 0
                  ? "All matching warehouses are already assigned"
                  : "No warehouses match"
              }
              description={
                search.trim()
                  ? "Try a different search term or status filter."
                  : alreadyAssignedIds.length > 0
                    ? "Try a different filter — this manager already covers everything in view."
                    : "No warehouses found for this status."
              }
            />
          ) : (
            <ul className="divide-y divide-gray-100">
              {items.map((w) => (
                <Row
                  key={w.id}
                  warehouse={w}
                  selected={selected.has(w.id)}
                  onToggle={() => toggleOne(w.id)}
                />
              ))}
            </ul>
          )}
        </div>

        <Notice
          tone="warning"
          icon={<Key size={16} color={semantic.warning[700]} variant="Bold" />}
        >
          Each warehouse&apos;s desk will be asked for a new password at its
          next sign-in.
        </Notice>

        <div className="flex items-center justify-end gap-2">
          <Button
            variant="default"
            onClick={handleClose}
            disabled={assignMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleAssign}
            loading={assignMutation.isPending}
            disabled={selected.size === 0}
          >
            {selected.size === 0
              ? "Select warehouses"
              : `Assign ${selected.size} warehouse${
                  selected.size === 1 ? "" : "s"
                }`}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

const Row = ({
  warehouse,
  selected,
  onToggle,
}: {
  warehouse: AdminWarehouse;
  selected: boolean;
  onToggle: () => void;
}) => {
  const subtitle = [
    warehouse.code,
    warehouse.location ||
      warehouse.address ||
      warehouse.state ||
      "Unspecified location",
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <li>
      <label
        className={`flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors ${
          selected ? "bg-brand-25" : "hover:bg-gray-50"
        }`}
      >
        <Checkbox
          size="sm"
          checked={selected}
          onChange={onToggle}
          aria-label={`Select ${warehouse.name}`}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium text-gray-900">
            {warehouse.name}
          </span>
          <span className="truncate text-xs text-gray-500">{subtitle}</span>
        </div>
        <StatusBadge status={warehouse.status} />
      </label>
    </li>
  );
};

const ListSkeleton = () => (
  <ul className="divide-y divide-gray-100">
    {Array.from({ length: 5 }).map((_, i) => (
      <li key={i} className="flex items-center gap-3 px-4 py-3">
        <Skeleton height={18} width={18} radius="sm" />
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton height={12} width="50%" />
          <Skeleton height={10} width="35%" />
        </div>
        <Skeleton height={18} width={70} radius="xl" />
      </li>
    ))}
  </ul>
);
