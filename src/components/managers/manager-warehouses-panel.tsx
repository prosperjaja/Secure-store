"use client";

import { useState } from "react";
import { Skeleton, Tooltip } from "@mantine/core";
import { Add, Building, CloseSquare, Refresh, Warning2 } from "iconsax-reactjs";

import { ManagerWarehouseRef } from "../../api/types/managers";
import {
  useManagerWarehouses,
  useUnassignManagerWarehouse,
} from "../../hooks/managers/use-manager-warehouses";
import { AssignWarehousesModal } from "./assign-warehouses-modal";
import { ConfirmActionModal } from "./confirm-action-modal";

type Props = {
  managerId: string;
};

export const ManagerWarehousesPanel = ({ managerId }: Props) => {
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

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 bg-gradient-to-r from-[#FBFAFF] via-white to-[#FBFAFF] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#EFF8FF] text-[#175CD3] flex-shrink-0">
            <Building size={14} color="currentColor" variant="Bold" />
          </span>
          <h3 className="text-[13px] font-semibold text-[#101828] truncate">
            Warehouses
          </h3>
          {!warehouses.isLoading && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#F4F3FF] text-[#5925DC] ring-1 ring-inset ring-[#E0DDFF]">
              {items.length}
            </span>
          )}
        </div>
        <Tooltip label="Assign warehouses" withArrow color="dark">
          <button
            type="button"
            onClick={() => setIsAssignOpen(true)}
            aria-label="Assign warehouses"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-gradient-to-br from-[#7A4CFF] via-[#5D3DEB] to-[#3850D9] rounded-lg shadow-[0_2px_6px_-1px_rgba(88,53,217,0.4)] ring-1 ring-inset ring-white/15 hover:shadow-[0_4px_12px_-2px_rgba(88,53,217,0.55)] hover:-translate-y-[1px] active:translate-y-0 cursor-pointer transition-all duration-150 flex-shrink-0"
          >
            <Add size={13} color="#fff" />
            Assign
          </button>
        </Tooltip>
      </div>

      {warehouses.isLoading ? (
        <div className="p-4 flex flex-col gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton height={36} width={36} radius="md" />
              <div className="flex-1 flex flex-col gap-1.5">
                <Skeleton height={12} width="40%" />
                <Skeleton height={10} width="30%" />
              </div>
              <Skeleton height={24} width={24} radius="md" />
            </div>
          ))}
        </div>
      ) : warehouses.isError ? (
        <div className="p-4">
          <ErrorPanel
            title="Couldn't load assigned warehouses"
            onRetry={() => warehouses.refetch()}
            isRetrying={warehouses.isFetching}
          />
        </div>
      ) : items.length === 0 ? (
        <div className="p-8 flex flex-col items-center text-center gap-2">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#EFF8FF] text-[#175CD3]">
            <Building size={16} color="currentColor" variant="Bold" />
          </span>
          <p className="text-sm font-semibold text-[#101828]">
            No warehouses assigned
          </p>
          <p className="text-xs text-[#667085] max-w-xs">
            Assign one or more warehouses so this manager can start managing
            receipts and clients.
          </p>
          <button
            type="button"
            onClick={() => setIsAssignOpen(true)}
            className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-br from-[#7A4CFF] via-[#5D3DEB] to-[#3850D9] rounded-lg shadow-[0_4px_10px_-2px_rgba(88,53,217,0.45)] ring-1 ring-inset ring-white/15 hover:shadow-[0_6px_16px_-3px_rgba(88,53,217,0.6)] hover:-translate-y-[1px] active:translate-y-0 cursor-pointer transition-all duration-150"
          >
            <Add size={14} color="#fff" />
            Assign warehouses
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-[#F2F4F7]">
          {items.map((w) => {
            const isUnassigning =
              unassign.isPending && unassign.variables === w.id;
            const meta = [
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
                className="group px-3 py-2.5 flex items-start gap-2.5 hover:bg-[#FBFAFF]/40 transition-colors"
              >
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#EFF8FF] text-[#175CD3] flex-shrink-0 mt-0.5">
                  <Building size={13} color="currentColor" variant="Bold" />
                </span>
                <div className="flex-1 min-w-0 flex flex-col leading-tight gap-0.5">
                  <span
                    className="text-[13px] font-semibold text-[#101828] truncate"
                    title={w.name}
                  >
                    {w.name}
                  </span>
                  <div className="flex items-center gap-1 flex-wrap">
                    {w.code && (
                      <span className="inline-flex items-center px-1 py-0 rounded text-[9px] font-bold font-mono bg-[#F2F4F7] text-[#475467] ring-1 ring-inset ring-[#E4E7EC]">
                        {w.code}
                      </span>
                    )}
                    {meta && (
                      <span className="text-[11px] text-[#667085] truncate">
                        {meta}
                      </span>
                    )}
                  </div>
                  {w.assignedAt && (
                    <span className="text-[10px] text-[#98A2B3]">
                      Assigned {formatAssignedDate(w.assignedAt)}
                    </span>
                  )}
                </div>
                <Tooltip label="Unassign" withArrow color="dark">
                  <button
                    type="button"
                    onClick={() => setPendingUnassign(w)}
                    disabled={isUnassigning}
                    aria-label={`Unassign ${w.name}`}
                    className="inline-flex items-center justify-center w-6 h-6 rounded-md text-[#98A2B3] hover:text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0 opacity-0 group-hover:opacity-100 focus:opacity-100"
                  >
                    {isUnassigning ? (
                      <span className="inline-block w-3 h-3 rounded-full border-2 border-[#B42318]/30 border-t-[#B42318] animate-spin" />
                    ) : (
                      <CloseSquare size={13} color="currentColor" />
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
            <>
              Remove this manager from{" "}
              <span className="font-semibold text-[#101828]">
                {pendingUnassign.name}
              </span>
              . They&apos;ll lose access to receipts, clients, and reports for
              this warehouse until reassigned.
            </>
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
    </div>
  );
};

const formatAssignedDate = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "today";
  if (diffDays === 1) return "yesterday";
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const ErrorPanel = ({
  title,
  onRetry,
  isRetrying,
}: {
  title: string;
  onRetry: () => void;
  isRetrying: boolean;
}) => (
  <div className="flex items-center gap-3 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-3">
    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white text-[#B42318]">
      <Warning2 size={16} color="currentColor" variant="Bold" />
    </span>
    <div className="flex-1 flex flex-col">
      <span className="text-sm font-semibold text-[#B42318]">{title}</span>
      <span className="text-xs text-[#B42318]/80">Please retry.</span>
    </div>
    <button
      type="button"
      onClick={onRetry}
      disabled={isRetrying}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#B42318] bg-white ring-1 ring-inset ring-[#FECDCA] hover:bg-[#FEF3F2] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
    >
      <Refresh
        size={12}
        color="currentColor"
        className={isRetrying ? "animate-spin" : undefined}
      />
      {isRetrying ? "Retrying…" : "Retry"}
    </button>
  </div>
);
