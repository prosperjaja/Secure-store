"use client";

import { useState } from "react";
import { Loader, Skeleton, Tooltip } from "@mantine/core";
import { Add, CloseCircle } from "iconsax-reactjs";
import Link from "next/link";

import {
  WarehouseManagerRef,
  warehouseManagerName,
} from "../../api/types/admin-warehouses";
import {
  useRemoveWarehouseManager,
  useWarehouseManagers,
} from "../../hooks/admin-warehouses/use-warehouse-managers";
import { ConfirmActionModal } from "../managers/confirm-action-modal";
import { EmptyState } from "../shared/empty-state";
import { PersonAvatar } from "../shared/person-avatar";
import { Button } from "../ui/mantine/button";
import { Card } from "../ui/page";
import { StatusBadge } from "../ui/status-badge";
import { gray } from "../ui/tokens";
import { AssignManagersModal } from "./assign-managers-modal";

type Props = {
  warehouseId: string;
};

export const WarehouseManagersPanel = ({ warehouseId }: Props) => {
  const managers = useWarehouseManagers(warehouseId);
  const remove = useRemoveWarehouseManager(warehouseId);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [pendingRemove, setPendingRemove] =
    useState<WarehouseManagerRef | null>(null);

  const items = managers.data ?? [];
  const assignedIds = items.map((m) => m.id);
  const pendingName = pendingRemove
    ? warehouseManagerName(pendingRemove) || "This manager"
    : "";

  const handleConfirmRemove = () => {
    if (!pendingRemove) return;
    remove.mutate(pendingRemove.id, {
      onSuccess: () => setPendingRemove(null),
    });
  };

  return (
    <Card
      flush
      title={
        <span className="inline-flex items-baseline gap-2">
          Managers
          {!managers.isLoading && (
            <span className="text-sm font-normal text-gray-500 tabular-nums">
              {items.length}
            </span>
          )}
        </span>
      }
      actions={
        <Button
          variant="default"
          size="sm"
          onClick={() => setIsAssignOpen(true)}
          leftSection={<Add size={14} color={gray[600]} />}
        >
          Assign
        </Button>
      }
    >
      {managers.isLoading ? (
        <div className="flex flex-col gap-3 p-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton height={32} width={32} circle />
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton height={11} width="45%" />
                <Skeleton height={9} width="60%" />
              </div>
            </div>
          ))}
        </div>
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
          title="No managers assigned"
          description="Assign one or more managers so this warehouse can be operated."
          action={
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsAssignOpen(true)}
            >
              Assign managers
            </Button>
          }
        />
      ) : (
        <ul className="divide-y divide-gray-100">
          {items.map((m) => (
            <ManagerRow
              key={m.id}
              manager={m}
              removing={remove.isPending && remove.variables === m.id}
              onRemove={() => setPendingRemove(m)}
            />
          ))}
        </ul>
      )}

      <AssignManagersModal
        opened={isAssignOpen}
        onClose={() => setIsAssignOpen(false)}
        warehouseId={warehouseId}
        alreadyAssignedIds={assignedIds}
      />

      <ConfirmActionModal
        opened={Boolean(pendingRemove)}
        title="Remove manager from this warehouse?"
        description={
          <div className="flex flex-col gap-2">
            <p>
              <span className="font-medium text-gray-900">{pendingName}</span>{" "}
              loses access to this warehouse&apos;s receipts, clients and
              reports.
            </p>
            <p>
              The warehouse desk will be asked for a new password at its next
              sign-in. Until then the current password still works: to lock
              them out straight away, reset it under Warehouse credentials
              below.
            </p>
          </div>
        }
        confirmLabel="Remove"
        pendingLabel="Removing…"
        tone="danger"
        isPending={remove.isPending}
        onCancel={() => {
          if (remove.isPending) return;
          setPendingRemove(null);
        }}
        onConfirm={handleConfirmRemove}
      />
    </Card>
  );
};

const ManagerRow = ({
  manager,
  removing,
  onRemove,
}: {
  manager: WarehouseManagerRef;
  removing: boolean;
  onRemove: () => void;
}) => {
  const name = warehouseManagerName(manager) || "—";
  const sub = [manager.managerCode, manager.email].filter(Boolean).join(" · ");
  // Rostered managers who aren't active can't sign in at the desk.
  const inactive = Boolean(manager.status && manager.status !== "ACTIVE");
  return (
    <li className="flex items-center gap-2 pr-3 transition-colors hover:bg-gray-50">
      <Link
        href={`/managers/${manager.id}`}
        className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-5"
      >
        <PersonAvatar src={manager.profilePhotoUrl} name={name} size={32} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium text-gray-900" title={name}>
            {name}
          </span>
          {sub && <span className="truncate text-xs text-gray-500">{sub}</span>}
        </div>
        {inactive && <StatusBadge status={manager.status} />}
      </Link>
      <Tooltip label="Remove from warehouse" withArrow>
        <button
          type="button"
          onClick={onRemove}
          disabled={removing}
          aria-label={`Remove ${name} from this warehouse`}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-danger-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {removing ? (
            <Loader size={14} color="red" />
          ) : (
            <CloseCircle size={16} color={gray[400]} />
          )}
        </button>
      </Tooltip>
    </li>
  );
};
