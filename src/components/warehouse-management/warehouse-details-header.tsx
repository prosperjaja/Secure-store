"use client";

import { Skeleton } from "@mantine/core";
import { Edit2, Location, People } from "iconsax-reactjs";

import {
  AdminWarehouseDetail,
  WAREHOUSE_TYPE_LABELS,
  WarehouseType,
  deskPasswordState,
  warehouseAssignedManagers,
  warehouseManagerName,
} from "../../api/types/admin-warehouses";
import { formatDate, formatQty } from "../../lib/format";
import { Button } from "../ui/mantine/button";
import { PageHeader } from "../ui/page";
import { StatusBadge } from "../ui/status-badge";
import { gray } from "../ui/tokens";
import { DeskPasswordBadge } from "./warehouse-credentials-panel";

type Props = {
  warehouse?: AdminWarehouseDetail;
  isLoading?: boolean;
  onEdit: () => void;
};

const managerSummary = (w: AdminWarehouseDetail): string => {
  const list = warehouseAssignedManagers(w);
  if (list.length === 0) return "No managers assigned";
  if (list.length === 1) return warehouseManagerName(list[0]) || "1 manager";
  return `${warehouseManagerName(list[0]) || "Manager"} + ${list.length - 1} more`;
};

export const WarehouseDetailsHeader = ({
  warehouse,
  isLoading,
  onEdit,
}: Props) => {
  if (isLoading || !warehouse) {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton height={12} width={80} />
        <Skeleton height={28} width={260} />
        <Skeleton height={14} width={380} />
      </div>
    );
  }

  const location =
    [warehouse.location, warehouse.state].filter(Boolean).join(", ") ||
    warehouse.address ||
    null;
  const iconColor = gray[400];
  const type = warehouse.type
    ? (WAREHOUSE_TYPE_LABELS[warehouse.type as WarehouseType] ??
      warehouse.type)
    : null;
  const capacity =
    typeof warehouse.capacityMt === "number" && warehouse.capacityMt > 0
      ? `${formatQty(warehouse.capacityMt)} MT capacity`
      : "Capacity not set";

  return (
    <PageHeader
      back={{ href: "/warehouse-management", label: "Warehouses" }}
      eyebrow="Warehouse"
      title={warehouse.name}
      meta={
        <>
          <StatusBadge status={warehouse.status} />
          {/* Set by any roster or credential change (BE phase 0). */}
          {deskPasswordState(warehouse) === "change-pending" && (
            <DeskPasswordBadge warehouse={warehouse} />
          )}
          {warehouse.code && (
            <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-xs font-medium text-gray-700 tabular-nums">
              {warehouse.code}
            </span>
          )}
          {type && <span>{type}</span>}
          <span className="tabular-nums">{capacity}</span>
          {location && (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <Location size={14} color={iconColor} />
              <span className="truncate">{location}</span>
            </span>
          )}
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <People size={14} color={iconColor} />
            <span className="truncate">{managerSummary(warehouse)}</span>
          </span>
          <span className="text-gray-400">
            Registered {formatDate(warehouse.createdAt)}
          </span>
        </>
      }
      actions={
        <Button
          variant="default"
          onClick={onEdit}
          leftSection={<Edit2 size={16} color={gray[600]} />}
        >
          Edit warehouse
        </Button>
      }
    />
  );
};
