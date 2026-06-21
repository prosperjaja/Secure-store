"use client";

import { useState } from "react";
import { Skeleton, Tooltip } from "@mantine/core";
import {
  Add,
  ArrowRight2,
  People,
  Refresh,
  Warning2,
} from "iconsax-reactjs";
import { useRouter } from "next/navigation";

import {
  WarehouseManagerRef,
  warehouseManagerName,
} from "../../api/types/admin-warehouses";
import { useWarehouseManagers } from "../../hooks/admin-warehouses/use-warehouse-managers";
import { AssignManagersModal } from "./assign-managers-modal";

type Props = {
  warehouseId: string;
};

export const WarehouseManagersPanel = ({ warehouseId }: Props) => {
  const router = useRouter();
  const managers = useWarehouseManagers(warehouseId);
  const [isAssignOpen, setIsAssignOpen] = useState(false);

  const items = managers.data ?? [];
  const assignedIds = items.map((m) => m.id);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 bg-gradient-to-r from-[#FBFAFF] via-white to-[#FBFAFF] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#F4F3FF] text-[#5925DC] flex-shrink-0">
            <People size={14} color="currentColor" variant="Bold" />
          </span>
          <h3 className="text-[13px] font-semibold text-[#101828] truncate">
            Managers
          </h3>
          {!managers.isLoading && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#F4F3FF] text-[#5925DC] ring-1 ring-inset ring-[#E0DDFF]">
              {items.length}
            </span>
          )}
        </div>
        <Tooltip label="Assign managers" withArrow color="dark">
          <button
            type="button"
            onClick={() => setIsAssignOpen(true)}
            aria-label="Assign managers"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-gradient-to-br from-[#7A4CFF] via-[#5D3DEB] to-[#3850D9] rounded-lg shadow-[0_2px_6px_-1px_rgba(88,53,217,0.4)] ring-1 ring-inset ring-white/15 hover:shadow-[0_4px_12px_-2px_rgba(88,53,217,0.55)] hover:-translate-y-[1px] active:translate-y-0 cursor-pointer transition-all duration-150 flex-shrink-0"
          >
            <Add size={13} color="#fff" />
            Assign
          </button>
        </Tooltip>
      </div>

      {managers.isLoading ? (
        <div className="p-4 flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-2.5">
              <Skeleton height={28} width={28} radius="xl" />
              <div className="flex-1 flex flex-col gap-1.5">
                <Skeleton height={11} width="45%" />
                <Skeleton height={9} width="60%" />
              </div>
            </div>
          ))}
        </div>
      ) : managers.isError ? (
        <div className="p-4">
          <ErrorPanel
            title="Couldn't load managers"
            onRetry={() => managers.refetch()}
            isRetrying={managers.isFetching}
          />
        </div>
      ) : items.length === 0 ? (
        <div className="p-7 flex flex-col items-center text-center gap-2">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#F4F3FF] text-[#5925DC]">
            <People size={16} color="currentColor" variant="Bold" />
          </span>
          <p className="text-sm font-semibold text-[#101828]">
            No managers assigned
          </p>
          <p className="text-xs text-[#667085] max-w-[240px]">
            Assign one or more managers so this warehouse can be operated.
          </p>
          <button
            type="button"
            onClick={() => setIsAssignOpen(true)}
            className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-br from-[#7A4CFF] via-[#5D3DEB] to-[#3850D9] rounded-lg shadow-[0_4px_10px_-2px_rgba(88,53,217,0.45)] ring-1 ring-inset ring-white/15 hover:shadow-[0_6px_16px_-3px_rgba(88,53,217,0.6)] hover:-translate-y-[1px] active:translate-y-0 cursor-pointer transition-all duration-150"
          >
            <Add size={14} color="#fff" />
            Assign managers
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-[#F2F4F7]">
          {items.map((m) => (
            <ManagerRow
              key={m.id}
              manager={m}
              onView={() => router.push(`/managers/${m.id}`)}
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
    </div>
  );
};

const ManagerRow = ({
  manager,
  onView,
}: {
  manager: WarehouseManagerRef;
  onView: () => void;
}) => {
  const name = warehouseManagerName(manager) || "—";
  const initial = (name?.[0] ?? "M").toUpperCase();
  return (
    <li>
      <button
        type="button"
        onClick={onView}
        className="group w-full flex items-start gap-2.5 px-3 py-2.5 text-left hover:bg-[#FBFAFF]/40 cursor-pointer transition-colors"
      >
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-br from-[#3850d9] to-[#7a4cff] text-white font-semibold text-[11px] flex-shrink-0 mt-0.5">
          {initial}
        </span>
        <div className="flex-1 min-w-0 flex flex-col leading-tight gap-0.5">
          <span
            className="text-[13px] font-semibold text-[#101828] truncate"
            title={name}
          >
            {name}
          </span>
          <div className="flex items-center gap-1 flex-wrap">
            {manager.managerCode && (
              <span className="inline-flex items-center px-1 py-0 rounded text-[9px] font-bold font-mono bg-[#F2F4F7] text-[#475467] ring-1 ring-inset ring-[#E4E7EC]">
                {manager.managerCode}
              </span>
            )}
            {manager.email && (
              <span className="text-[11px] text-[#667085] truncate">
                {manager.email}
              </span>
            )}
          </div>
        </div>
        <ArrowRight2
          size={12}
          color="#98A2B3"
          className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-1"
        />
      </button>
    </li>
  );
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
  <div className="flex items-center gap-3 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-3 py-2.5">
    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white text-[#B42318]">
      <Warning2 size={14} color="currentColor" variant="Bold" />
    </span>
    <div className="flex-1 flex flex-col">
      <span className="text-xs font-semibold text-[#B42318]">{title}</span>
      <span className="text-[11px] text-[#B42318]/80">Please retry.</span>
    </div>
    <button
      type="button"
      onClick={onRetry}
      disabled={isRetrying}
      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold text-[#B42318] bg-white ring-1 ring-inset ring-[#FECDCA] hover:bg-[#FEF3F2] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
    >
      <Refresh
        size={11}
        color="currentColor"
        className={isRetrying ? "animate-spin" : undefined}
      />
      {isRetrying ? "…" : "Retry"}
    </button>
  </div>
);
