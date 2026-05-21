"use client";

import { Skeleton } from "@mantine/core";
import { Building, Edit2, Location } from "iconsax-reactjs";

import {
  AdminWarehouseDetail,
  ADMIN_WAREHOUSE_STATUS_LABELS,
  AdminWarehouseStatus,
  WAREHOUSE_TYPE_LABELS,
  WarehouseType,
  warehouseAssignedManagers,
  warehouseManagerName,
} from "../../api/types/admin-warehouses";

type Props = {
  warehouse?: AdminWarehouseDetail;
  isLoading?: boolean;
  onEdit: () => void;
};

const STATUS_TONES: Record<
  AdminWarehouseStatus,
  { text: string; bg: string; ring: string; dot: string }
> = {
  ACTIVE: {
    text: "text-emerald-200",
    bg: "bg-emerald-500/15",
    ring: "ring-emerald-400/30",
    dot: "bg-emerald-300",
  },
  INACTIVE: {
    text: "text-slate-200",
    bg: "bg-white/10",
    ring: "ring-white/20",
    dot: "bg-slate-300",
  },
  MAINTENANCE: {
    text: "text-amber-200",
    bg: "bg-amber-500/15",
    ring: "ring-amber-400/30",
    dot: "bg-amber-300",
  },
};

const formatDate = (d?: string | null) => {
  if (!d) return "—";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatCapacity = (w: AdminWarehouseDetail): string =>
  typeof w.capacityMt === "number" && w.capacityMt > 0
    ? `${w.capacityMt.toLocaleString()} MT`
    : "Unspecified";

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
      <div
        className="relative overflow-hidden rounded-2xl p-6 text-white"
        style={{
          backgroundImage:
            "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
        }}
      >
        <div className="flex items-center gap-4">
          <Skeleton height={64} width={64} radius="md" />
          <div className="flex flex-col gap-2 flex-1">
            <Skeleton height={22} width={220} />
            <Skeleton height={14} width={300} />
            <Skeleton height={14} width={240} />
          </div>
          <Skeleton height={36} width={140} radius="md" />
        </div>
      </div>
    );
  }

  const tone = STATUS_TONES[warehouse.status] ?? STATUS_TONES.INACTIVE;
  const location =
    [warehouse.location, warehouse.state].filter(Boolean).join(", ") ||
    warehouse.address ||
    null;

  return (
    <section
      className="relative overflow-hidden rounded-2xl text-white shadow-[0_14px_38px_-18px_rgba(40,30,160,0.45)]"
      style={{
        backgroundImage:
          "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
      }}
    >
      <div className="pointer-events-none absolute -top-20 -right-12 w-64 h-64 rounded-full bg-[#7a4cff]/30 blur-3xl" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      <div className="relative p-6 flex items-start justify-between gap-4 flex-wrap">
        {/* Identity */}
        <div className="flex items-start gap-4">
          <span className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-white/30 to-white/15 text-white ring-2 ring-white/30 backdrop-blur shadow-[0_4px_14px_-4px_rgba(0,0,0,0.45)]">
            <Building size={24} color="#fff" variant="Bold" />
          </span>

          <div className="flex flex-col gap-2 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-xl md:text-2xl font-bold tracking-tight">
                {warehouse.name}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ring-1 ring-inset ${tone.bg} ${tone.text} ${tone.ring}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${tone.dot}`} />
                {ADMIN_WAREHOUSE_STATUS_LABELS[warehouse.status] ??
                  warehouse.status}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs text-white/85 flex-wrap">
              {warehouse.code && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold font-mono bg-white/10 border border-white/20 backdrop-blur">
                  {warehouse.code}
                </span>
              )}
              {warehouse.type && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white/10 border border-white/20 backdrop-blur">
                  {WAREHOUSE_TYPE_LABELS[warehouse.type as WarehouseType] ??
                    warehouse.type}
                </span>
              )}
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white/10 border border-white/20 backdrop-blur">
                {formatCapacity(warehouse)}
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs text-white/75 flex-wrap">
              {location && (
                <span className="inline-flex items-center gap-1">
                  <Location size={11} color="#fff" />
                  {location}
                </span>
              )}
              {location && (
                <span className="w-1 h-1 rounded-full bg-white/30" />
              )}
              <span>Managers: {managerSummary(warehouse)}</span>
            </div>

            <span className="text-[11px] text-white/60">
              Registered {formatDate(warehouse.createdAt)}
            </span>
          </div>
        </div>

        {/* Actions */}
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-[#3850d9] bg-white hover:bg-white/95 rounded-lg cursor-pointer transition-colors shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)]"
        >
          <Edit2 size={14} color="#3850d9" />
          Edit warehouse
        </button>
      </div>
    </section>
  );
};
