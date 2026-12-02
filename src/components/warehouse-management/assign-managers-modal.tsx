"use client";

import { useEffect, useMemo, useState } from "react";
import { Checkbox, Modal, Skeleton } from "@mantine/core";
import { Key } from "iconsax-reactjs";

import { Manager, managerFullName } from "../../api/types/managers";
import { MAX_PAGE_SIZE } from "../../api/types/common";
import { useManagers } from "../../hooks/managers/use-managers";
import { useAssignWarehouseManagers } from "../../hooks/admin-warehouses/use-warehouse-managers";
import { DESK_PASSWORD_NOTE } from "../../lib/roster";
import { EmptyState } from "../shared/empty-state";
import { PersonAvatar } from "../shared/person-avatar";
import { Notice } from "../shared/collateral-ui";
import { SearchField } from "../ui/filters";
import { Button } from "../ui/mantine/button";
import { semantic } from "../ui/tokens";

type Props = {
  opened: boolean;
  onClose: () => void;
  warehouseId: string;
  /** Managers already assigned — hidden from the picker. */
  alreadyAssignedIds: string[];
};

export const AssignManagersModal = ({
  opened,
  onClose,
  warehouseId,
  alreadyAssignedIds,
}: Props) => {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const params = useMemo(
    () => ({
      search: search.trim() || undefined,
      // Only ACTIVE warehouse managers can join a roster (anything else is
      // 400 INVALID_MANAGER_IDS), so no other status is offered.
      status: "ACTIVE" as const,
      limit: MAX_PAGE_SIZE,
    }),
    [search]
  );

  const managers = useManagers(params);
  const nameOf = (id: string) => {
    const m = managers.data?.items.find((x) => x.id === id);
    return m ? managerFullName(m) : null;
  };
  const assignMutation = useAssignWarehouseManagers(warehouseId, { nameOf });

  useEffect(() => {
    if (!opened) return;
    setSelected(new Set());
    setSearch("");
  }, [opened]);

  const assignedSet = useMemo(
    () => new Set(alreadyAssignedIds),
    [alreadyAssignedIds]
  );
  const items = useMemo(
    () =>
      (managers.data?.items ?? []).filter((m) => !assignedSet.has(m.id)),
    [managers.data, assignedSet]
  );

  const allVisibleSelected =
    items.length > 0 && items.every((m) => selected.has(m.id));
  const someVisibleSelected =
    !allVisibleSelected && items.some((m) => selected.has(m.id));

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
      if (allVisibleSelected) items.forEach((m) => next.delete(m.id));
      else items.forEach((m) => next.add(m.id));
      return next;
    });

  const handleClose = () => {
    if (assignMutation.isPending) return;
    onClose();
  };

  const handleAssign = () => {
    if (selected.size === 0) return;
    assignMutation.mutate(
      { managerIds: Array.from(selected) },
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
            Assign managers
          </h2>
          <p className="text-sm text-gray-500">
            Add active managers to this warehouse. Managers already here are
            hidden.
          </p>
        </div>

        <SearchField
          value={search}
          onChange={setSearch}
          placeholder="Search active managers"
        />

        {!managers.isLoading && !managers.isError && items.length > 0 && (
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
          {managers.isLoading ? (
            <ListSkeleton />
          ) : managers.isError ? (
            <EmptyState
              compact
              tone="error"
              title="Couldn't load managers"
              action={
                <button
                  type="button"
                  onClick={() => managers.refetch()}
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
                (managers.data?.items ?? []).length > 0
                  ? "All matching managers are already assigned"
                  : search.trim()
                    ? "No active managers match"
                    : "No active managers"
              }
              description={
                search.trim()
                  ? "Try a different search term."
                  : "Only active managers can be assigned. Activate one on the Managers page first."
              }
            />
          ) : (
            <ul className="divide-y divide-gray-100">
              {items.map((m) => (
                <Row
                  key={m.id}
                  manager={m}
                  selected={selected.has(m.id)}
                  onToggle={() => toggleOne(m.id)}
                />
              ))}
            </ul>
          )}
        </div>

        <Notice
          tone="warning"
          icon={<Key size={16} color={semantic.warning[700]} variant="Bold" />}
        >
          {DESK_PASSWORD_NOTE}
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
              ? "Select managers"
              : `Assign ${selected.size} manager${
                  selected.size === 1 ? "" : "s"
                }`}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

const Row = ({
  manager,
  selected,
  onToggle,
}: {
  manager: Manager;
  selected: boolean;
  onToggle: () => void;
}) => {
  const name = managerFullName(manager) || "—";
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
          aria-label={`Select ${name}`}
        />
        <PersonAvatar src={manager.profilePhotoUrl} name={name} size={32} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium text-gray-900">
            {name}
          </span>
          {(manager.managerCode || manager.email) && (
            <span className="truncate text-xs text-gray-500">
              {[manager.managerCode, manager.email].filter(Boolean).join(" · ")}
            </span>
          )}
        </div>
      </label>
    </li>
  );
};

const ListSkeleton = () => (
  <ul className="divide-y divide-gray-100">
    {Array.from({ length: 5 }).map((_, i) => (
      <li key={i} className="flex items-center gap-3 px-4 py-3">
        <Skeleton height={18} width={18} radius="sm" />
        <Skeleton height={32} width={32} circle />
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton height={12} width="50%" />
          <Skeleton height={10} width="35%" />
        </div>
      </li>
    ))}
  </ul>
);
