"use client";

import { useEffect, useMemo, useState } from "react";
import { Checkbox, Modal, Skeleton } from "@mantine/core";
import clsx from "clsx";

import { ModalFooter, ModalHeader } from "./panel-parts";
import { Button } from "../../ui/mantine/button";
import { FilterMenu, SearchField } from "../../ui/filters";
import { StatusBadge } from "../../ui/status-badge";
import { EmptyState } from "../../shared/empty-state";

import {
  AdminWarehouse,
  AdminWarehouseStatus,
  ADMIN_WAREHOUSE_STATUS_LABELS,
} from "../../../api/types/admin-warehouses";
import { GradingCommodity } from "../../../api/types/grading";
import { useAdminWarehouses } from "../../../hooks/admin-warehouses/use-admin-warehouses";
import { useApplyGradingToWarehouses } from "../../../hooks/grading/use-apply-grading-to-warehouses";

type Props = {
  opened: boolean;
  onClose: () => void;
  commodity: GradingCommodity | null;
};

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  ...(["ACTIVE", "INACTIVE", "MAINTENANCE"] as AdminWarehouseStatus[]).map(
    (s) => ({ value: s, label: ADMIN_WAREHOUSE_STATUS_LABELS[s] }),
  ),
];

export const ApplyToWarehousesModal = ({
  opened,
  onClose,
  commodity,
}: Props) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | AdminWarehouseStatus
  >("ACTIVE");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const params = useMemo(
    () => ({
      search: search.trim() || undefined,
      status: statusFilter === "ALL" ? undefined : statusFilter,
      limit: 100,
    }),
    [search, statusFilter],
  );

  const warehouses = useAdminWarehouses(params, { enabled: opened });
  const applyMutation = useApplyGradingToWarehouses();

  // Reset selection / filters whenever the modal is reopened or commodity changes.
  useEffect(() => {
    if (!opened) return;
    setSelected(new Set());
    setSearch("");
    setStatusFilter("ACTIVE");
  }, [opened, commodity?.id]);

  const items = warehouses.data?.items ?? [];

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

  const toggleAllVisible = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        items.forEach((w) => next.delete(w.id));
      } else {
        items.forEach((w) => next.add(w.id));
      }
      return next;
    });
  };

  const handleClose = () => {
    if (applyMutation.isPending) return;
    onClose();
  };

  const handleApply = () => {
    if (!commodity || selected.size === 0) return;
    applyMutation.mutate(
      {
        commodityId: commodity.id,
        warehouseIds: Array.from(selected),
      },
      { onSuccess: () => onClose() },
    );
  };

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      withCloseButton={false}
      centered
      size="lg"
      radius="lg"
      padding={0}
      closeOnClickOutside={!applyMutation.isPending}
      closeOnEscape={!applyMutation.isPending}
    >
      <ModalHeader
        title="Apply to warehouses"
        description={
          commodity
            ? `Link the “${commodity.name}” grading setup to the warehouses you select.`
            : "Pick a commodity first."
        }
        onClose={handleClose}
        closeDisabled={applyMutation.isPending}
      />

      <div className="flex flex-col gap-3 px-5 py-5 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Search warehouses"
            className="sm:flex-1"
          />
          <FilterMenu
            label="Status"
            options={STATUS_OPTIONS}
            value={statusFilter === "ALL" ? "" : statusFilter}
            onChange={(v) =>
              setStatusFilter((v || "ALL") as "ALL" | AdminWarehouseStatus)
            }
          />
        </div>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          {!warehouses.isLoading && !warehouses.isError && items.length > 0 && (
            <div className="flex items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-4 py-2.5">
              <Checkbox
                size="xs"
                checked={allVisibleSelected}
                indeterminate={someVisibleSelected}
                onChange={toggleAllVisible}
                label="Select all visible"
                classNames={{ label: "text-xs font-medium text-gray-500" }}
              />
              <span className="text-xs text-gray-500 tabular-nums">
                {selected.size} selected
              </span>
            </div>
          )}

          <div className="max-h-[360px] overflow-y-auto">
            {warehouses.isLoading ? (
              <WarehouseListSkeleton />
            ) : warehouses.isError ? (
              <EmptyState
                compact
                tone="error"
                title="Couldn't load warehouses"
                description="Something went wrong talking to the server."
                action={
                  <Button
                    variant="default"
                    size="xs"
                    onClick={() => warehouses.refetch()}
                    loading={warehouses.isFetching}
                  >
                    Try again
                  </Button>
                }
              />
            ) : items.length === 0 ? (
              <EmptyState
                compact
                title="No warehouses match"
                description={
                  search.trim()
                    ? "Try a different search term or status."
                    : "No warehouses found for this status."
                }
              />
            ) : (
              <ul className="divide-y divide-gray-100">
                {items.map((w) => (
                  <WarehouseRow
                    key={w.id}
                    warehouse={w}
                    selected={selected.has(w.id)}
                    onToggle={() => toggleOne(w.id)}
                  />
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <ModalFooter>
        <Button
          variant="default"
          onClick={handleClose}
          disabled={applyMutation.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleApply}
          loading={applyMutation.isPending}
          disabled={selected.size === 0 || !commodity}
        >
          {selected.size === 0
            ? "Select warehouses"
            : `Apply to ${selected.size} warehouse${
                selected.size === 1 ? "" : "s"
              }`}
        </Button>
      </ModalFooter>
    </Modal>
  );
};

/* ───────────────────────── Sub-components ───────────────────────── */

const WarehouseRow = ({
  warehouse,
  selected,
  onToggle,
}: {
  warehouse: AdminWarehouse;
  selected: boolean;
  onToggle: () => void;
}) => {
  const receiptCount = warehouse._count?.receipts;
  const subtitle =
    warehouse.location ||
    warehouse.address ||
    warehouse.state ||
    "Unspecified location";
  return (
    <li>
      <label
        className={clsx(
          "flex w-full cursor-pointer items-center gap-3 px-4 py-3 transition-colors",
          selected ? "bg-brand-50" : "hover:bg-gray-50",
        )}
      >
        <Checkbox
          size="sm"
          checked={selected}
          onChange={onToggle}
          aria-label={`Select ${warehouse.name}`}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-sm font-medium text-gray-900">
              {warehouse.name}
            </span>
            {warehouse.code && (
              <span className="shrink-0 rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] text-gray-600">
                {warehouse.code}
              </span>
            )}
          </div>
          <div className="flex min-w-0 items-center gap-1.5 text-xs text-gray-500">
            <span className="truncate">{subtitle}</span>
            {typeof receiptCount === "number" && (
              <span className="shrink-0 whitespace-nowrap tabular-nums">
                · {receiptCount} receipt{receiptCount === 1 ? "" : "s"}
              </span>
            )}
          </div>
        </div>
        <StatusBadge
          status={warehouse.status}
          label={ADMIN_WAREHOUSE_STATUS_LABELS[warehouse.status]}
        />
      </label>
    </li>
  );
};

const WarehouseListSkeleton = () => (
  <ul className="divide-y divide-gray-100">
    {Array.from({ length: 5 }).map((_, i) => (
      <li key={i} className="flex items-center gap-3 px-4 py-3">
        <Skeleton height={18} width={18} radius="sm" />
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton height={12} width="50%" />
          <Skeleton height={10} width="35%" />
        </div>
        <Skeleton height={18} width={64} radius="xl" />
      </li>
    ))}
  </ul>
);
