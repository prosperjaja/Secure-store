"use client";

import { useState } from "react";
import { Loader, Skeleton, Tooltip } from "@mantine/core";
import { Add, CloseCircle } from "iconsax-reactjs";

import { ManagerStatus, ManagerWarehouseRef } from "../../api/types/managers";
import {
  useManagerWarehouses,
  useUnassignManagerWarehouse,
} from "../../hooks/managers/use-manager-warehouses";
import { formatDate } from "../../lib/format";
import { DESK_LOCKOUT_NOTE } from "../../lib/roster";
import { EmptyState } from "../shared/empty-state";
import { Button } from "../ui/mantine/button";
import { Card } from "../ui/page";
import { gray } from "../ui/tokens";
import { AssignWarehousesModal } from "./assign-warehouses-modal";
import { ConfirmActionModal } from "./confirm-action-modal";

type Props = {
  managerId: string;
  /** Only ACTIVE managers can be put on a warehouse roster. */
  managerStatus?: ManagerStatus;
};

export const ManagerWarehousesPanel = ({ managerId, managerStatus }: Props) => {
  const warehouses = useManagerWarehouses(managerId);
  const unassign = useUnassignManagerWarehouse(managerId);

  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [pendingUnassign, setPendingUnassign] =
    useState<ManagerWarehouseRef | null>(null);

  const handleConfirmUnassign = () => {
    if (!pendingUnassign) return;
    unassign.mutate(pendingUnassign.id, {
      onSuccess: () => setPendingUnassign(null),
    });
  };

  const items = warehouses.data ?? [];
  const assignedIds = items.map((w) => w.id);
  const canAssign = !managerStatus || managerStatus === "ACTIVE";
  const assignBlockedHint =
    "Only active managers can be assigned to warehouses. Activate this manager first.";

  return (
    <Card
      flush
      title={
        <span className="inline-flex items-baseline gap-2">
          Warehouses
          {!warehouses.isLoading && (
            <span className="text-sm font-normal text-gray-500 tabular-nums">
              {items.length}
            </span>
          )}
        </span>
      }
      actions={
        <Tooltip label={assignBlockedHint} disabled={canAssign} withArrow multiline w={240}>
          <span className="inline-flex">
            <Button
              variant="default"
              size="sm"
              onClick={() => setIsAssignOpen(true)}
              disabled={!canAssign}
              leftSection={<Add size={14} color={gray[600]} />}
            >
              Assign
            </Button>
          </span>
        </Tooltip>
      }
    >
      {warehouses.isLoading ? (
        <div className="flex flex-col gap-3 p-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <Skeleton height={12} width="50%" />
              <Skeleton height={10} width="35%" />
            </div>
          ))}
        </div>
      ) : warehouses.isError ? (
        <EmptyState
          compact
          tone="error"
          title="Couldn't load assigned warehouses"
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
          title="No warehouses assigned"
          description={
            canAssign
              ? "Assign one or more warehouses so this manager can start handling receipts and clients."
              : assignBlockedHint
          }
          action={
            canAssign ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsAssignOpen(true)}
              >
                Assign warehouses
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="divide-y divide-gray-100">
          {items.map((w) => {
            const isUnassigning =
              unassign.isPending && unassign.variables === w.id;
            const facts = [
              w.code,
              w.location,
              typeof w._count?.receipts === "number"
                ? `${w._count.receipts} receipt${
                    w._count.receipts === 1 ? "" : "s"
                  }`
                : null,
            ]
              .filter((x): x is string => Boolean(x))
              .join(" · ");
            return (
              <li
                key={w.id}
                className="flex items-start justify-between gap-3 px-5 py-3"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span
                    className="truncate text-sm font-medium text-gray-900"
                    title={w.name}
                  >
                    {w.name}
                  </span>
                  {facts && (
                    <span className="truncate text-xs text-gray-500">
                      {facts}
                    </span>
                  )}
                  {w.assignedAt && (
                    <span className="text-xs text-gray-400">
                      Assigned {formatDate(w.assignedAt)}
                    </span>
                  )}
                </div>
                <Tooltip label="Unassign" withArrow>
                  <button
                    type="button"
                    onClick={() => setPendingUnassign(w)}
                    disabled={isUnassigning}
                    aria-label={`Unassign ${w.name}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-danger-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isUnassigning ? (
                      <Loader size={14} color="red" />
                    ) : (
                      <CloseCircle size={16} color={gray[400]} />
                    )}
                  </button>
                </Tooltip>
              </li>
            );
          })}
        </ul>
      )}

      <AssignWarehousesModal
        opened={isAssignOpen}
        onClose={() => setIsAssignOpen(false)}
        managerId={managerId}
        alreadyAssignedIds={assignedIds}
      />

      <ConfirmActionModal
        opened={Boolean(pendingUnassign)}
        title="Unassign warehouse?"
        description={
          pendingUnassign ? (
            <div className="flex flex-col gap-2">
              <p>
                Remove this manager from{" "}
                <span className="font-medium text-gray-900">
                  {pendingUnassign.name}
                </span>
                . They&apos;ll lose access to receipts, clients and reports
                for this warehouse until reassigned.
              </p>
              <p>
                The warehouse desk will be asked for a new password at its
                next sign-in. {DESK_LOCKOUT_NOTE}
              </p>
            </div>
          ) : (
            "This will remove the manager's access to the warehouse."
          )
        }
        confirmLabel="Unassign"
        pendingLabel="Unassigning…"
        tone="danger"
        isPending={unassign.isPending}
        onCancel={() => {
          if (unassign.isPending) return;
          setPendingUnassign(null);
        }}
        onConfirm={handleConfirmUnassign}
      />
    </Card>
  );
};
