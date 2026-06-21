"use client";

import { Menu, Skeleton } from "@mantine/core";
import {
  ArrowDown2,
  Call,
  Edit2,
  Key,
  Location,
  More,
  PauseCircle,
  PlayCircle,
  ShieldCross,
  Sms,
} from "iconsax-reactjs";

import {
  Manager,
  MANAGER_STATUS_LABELS,
  ManagerStatus,
  managerAssignedWarehouses,
  managerFullName,
} from "../../api/types/managers";
import { AuthedImage } from "../shared/authed-image";

type Props = {
  manager?: Manager;
  isLoading?: boolean;
  onEdit: () => void;
  onActivate: () => void;
  onDeactivate: () => void;
  onSuspend: () => void;
  onResetPassword: () => void;
  pendingAction: "activate" | "deactivate" | "suspend" | "reset" | null;
};

const STATUS_TONES: Record<
  ManagerStatus,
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
  SUSPENDED: {
    text: "text-amber-200",
    bg: "bg-amber-500/15",
    ring: "ring-amber-400/30",
    dot: "bg-amber-300",
  },
  DEACTIVATED: {
    text: "text-rose-200",
    bg: "bg-rose-500/15",
    ring: "ring-rose-400/30",
    dot: "bg-rose-300",
  },
};

const formatDate = (d?: string | null) => {
  if (!d) return "—";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

export const ManagerDetailsHeader = ({
  manager,
  isLoading,
  onEdit,
  onActivate,
  onDeactivate,
  onSuspend,
  onResetPassword,
  pendingAction,
}: Props) => {
  if (isLoading || !manager) {
    return (
      <div
        className="relative overflow-hidden rounded-2xl p-6 text-white"
        style={{
          backgroundImage:
            "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
        }}
      >
        <div className="flex items-center gap-4">
          <Skeleton height={72} width={72} circle />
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

  const tone = STATUS_TONES[manager.status] ?? STATUS_TONES.INACTIVE;
  const name = managerFullName(manager) || "—";
  /*
   * Two-letter initials: first + last name. Falls back to the first
   * letter alone for single-token names (rare here since the BE requires
   * both) and to "MGR" if the projection somehow returns an empty name.
   */
  const initials = (() => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0 || parts[0] === "—") return "MGR";
    const first = parts[0]?.[0] ?? "";
    const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";
    return (first + last).toUpperCase() || "MGR";
  })();
  const assignedWarehouses = managerAssignedWarehouses(manager);
  const warehouseSummary =
    assignedWarehouses.length === 0
      ? "Unassigned"
      : assignedWarehouses.length === 1
      ? assignedWarehouses[0].name
      : `${assignedWarehouses[0].name} + ${assignedWarehouses.length - 1} more`;

  const isActive = manager.status === "ACTIVE";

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
          {/*
            Storage URLs require a JWT — using a bare <img src=...> hits a
            401 and renders broken (which is exactly what the screenshot
            showed). AuthedImage fetches with the token, blob-ifies, and on
            any failure renders the frosted-glass initials chip instead. No
            avatar can break: even if the upload was never completed,
            `src` is null and the fallback wins immediately with no fetch.
          */}
          <span className="relative inline-flex items-center justify-center w-16 h-16 rounded-2xl ring-2 ring-white/30 backdrop-blur shadow-[0_4px_14px_-4px_rgba(0,0,0,0.45)] overflow-hidden bg-gradient-to-br from-white/30 to-white/15">
            <AuthedImage
              src={manager.profilePhotoUrl}
              alt={name}
              className="w-full h-full object-cover text-white font-bold text-2xl bg-gradient-to-br from-white/30 to-white/15"
              fallback={
                <span className="text-white font-bold text-2xl">{initials}</span>
              }
            />
          </span>

          <div className="flex flex-col gap-2 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-xl md:text-2xl font-bold tracking-tight">
                {name}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ring-1 ring-inset ${tone.bg} ${tone.text} ${tone.ring}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${tone.dot}`} />
                {MANAGER_STATUS_LABELS[manager.status] ?? manager.status}
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs text-white/80 flex-wrap">
              {manager.managerCode && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold font-mono bg-white/10 border border-white/20 backdrop-blur">
                  {manager.managerCode}
                </span>
              )}
              {manager.phoneNumber && (
                <span className="inline-flex items-center gap-1">
                  <Call size={11} color="#fff" />
                  {manager.phoneNumber}
                </span>
              )}
              {manager.email && (
                <span className="inline-flex items-center gap-1">
                  <Sms size={11} color="#fff" />
                  {manager.email}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs text-white/75 flex-wrap">
              <span className="inline-flex items-center gap-1">
                <Location size={11} color="#fff" />
                {warehouseSummary}
              </span>
              {manager.residentialAddress && (
                <>
                  <span className="w-1 h-1 rounded-full bg-white/30" />
                  <span className="truncate max-w-[260px]">
                    {manager.residentialAddress}
                  </span>
                </>
              )}
            </div>

            <span className="text-[11px] text-white/60">
              Last activity: {formatDate(manager.lastActivityAt)}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-[#3850d9] bg-white hover:bg-white/95 rounded-lg cursor-pointer transition-colors shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)]"
          >
            <Edit2 size={14} color="#3850d9" />
            Edit
          </button>

          <Menu
            shadow="md"
            position="bottom-end"
            offset={4}
            classNames={{
              dropdown:
                "!rounded-xl !overflow-hidden !border !border-gray-100 !shadow-[0_24px_60px_-20px_rgba(16,24,40,0.35)]",
              item: "!text-sm",
            }}
          >
            <Menu.Target>
              <button
                type="button"
                className="inline-flex items-center gap-1 px-3 py-2 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur rounded-lg cursor-pointer transition-colors"
              >
                <More size={15} color="#fff" />
                Manage
                <ArrowDown2 size={12} color="#fff" />
              </button>
            </Menu.Target>
            <Menu.Dropdown>
              {!isActive && (
                <Menu.Item
                  onClick={onActivate}
                  disabled={pendingAction === "activate"}
                  leftSection={
                    <PlayCircle size={16} color="#067647" variant="Bold" />
                  }
                >
                  <span className="text-[#067647] font-semibold">
                    {pendingAction === "activate"
                      ? "Activating…"
                      : "Activate manager"}
                  </span>
                </Menu.Item>
              )}
              {isActive && (
                <Menu.Item
                  onClick={onSuspend}
                  disabled={pendingAction === "suspend"}
                  leftSection={
                    <PauseCircle size={16} color="#B54708" variant="Bold" />
                  }
                >
                  <span className="text-[#B54708] font-semibold">
                    {pendingAction === "suspend"
                      ? "Suspending…"
                      : "Suspend manager"}
                  </span>
                </Menu.Item>
              )}
              <Menu.Item
                onClick={onResetPassword}
                disabled={pendingAction === "reset"}
                leftSection={<Key size={16} color="#5925DC" variant="Bold" />}
              >
                <span className="text-[#5925DC] font-semibold">
                  {pendingAction === "reset" ? "Resetting…" : "Reset password"}
                </span>
              </Menu.Item>
              {manager.status !== "DEACTIVATED" && (
                <>
                  <Menu.Divider />
                  <Menu.Item
                    onClick={onDeactivate}
                    disabled={pendingAction === "deactivate"}
                    leftSection={
                      <ShieldCross size={16} color="#B42318" variant="Bold" />
                    }
                  >
                    <span className="text-[#B42318] font-semibold">
                      {pendingAction === "deactivate"
                        ? "Deactivating…"
                        : "Deactivate manager"}
                    </span>
                  </Menu.Item>
                </>
              )}
            </Menu.Dropdown>
          </Menu>
        </div>
      </div>
    </section>
  );
};
