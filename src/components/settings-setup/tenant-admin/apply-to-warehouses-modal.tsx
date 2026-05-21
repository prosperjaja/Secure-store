"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, Skeleton, TextInput } from "@mantine/core";
import {
  Building,
  Refresh,
  SearchNormal1,
  TickCircle,
  Warning2,
} from "iconsax-reactjs";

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

const STATUS_TONES: Record<
  AdminWarehouseStatus,
  { bg: string; text: string; ring: string; dot: string }
> = {
  ACTIVE: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#067647]",
    ring: "ring-[#ABEFC6]",
    dot: "bg-[#12B76A]",
  },
  INACTIVE: {
    bg: "bg-[#F2F4F7]",
    text: "text-[#475467]",
    ring: "ring-[#E4E7EC]",
    dot: "bg-[#98A2B3]",
  },
  MAINTENANCE: {
    bg: "bg-[#FFFAEB]",
    text: "text-[#B54708]",
    ring: "ring-[#FEDF89]",
    dot: "bg-[#F79009]",
  },
};

const STATUS_FILTERS: ("ALL" | AdminWarehouseStatus)[] = [
  "ALL",
  "ACTIVE",
  "INACTIVE",
  "MAINTENANCE",
];

export const ApplyToWarehousesModal = ({ opened, onClose, commodity }: Props) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | AdminWarehouseStatus>(
    "ACTIVE"
  );
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const params = useMemo(
    () => ({
      search: search.trim() || undefined,
      status: statusFilter === "ALL" ? undefined : statusFilter,
      limit: 100,
    }),
    [search, statusFilter]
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
      closeOnClickOutside={!applyMutation.isPending}
      closeOnEscape={!applyMutation.isPending}
    >
      <div className="flex flex-col">
        {/* Header band */}
        <div
          className="relative px-6 py-5 text-white overflow-hidden rounded-t-[12px]"
          style={{
            backgroundImage:
              "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
          }}
        >
          <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-[#7a4cff]/30 blur-3xl" />
          <div className="relative flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
              <Building size={18} color="#fff" variant="Bold" />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2 py-0.5 rounded-full text-white/95">
                Apply grading
              </span>
              <h2 className="text-lg font-bold tracking-tight">
                Apply to warehouses
              </h2>
              <p className="text-xs text-white/75">
                {commodity
                  ? `Bulk-link “${commodity.name}” grading config to the warehouses below.`
                  : "Pick a commodity first."}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {/* Filters */}
          <div className="flex items-center gap-3 flex-wrap">
            <TextInput
              placeholder="Search warehouses"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftSection={<SearchNormal1 size={14} color="#667085" />}
              classNames={{
                root: "flex-1 min-w-[180px]",
                input: "!h-10 !rounded-lg border-[#D0D5DD]",
              }}
            />
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB]">
              {STATUS_FILTERS.map((s) => {
                const active = statusFilter === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatusFilter(s)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-white text-[#101828] shadow-[0_1px_2px_rgba(16,24,40,0.06)]"
                        : "text-[#667085] hover:text-[#344054]"
                    }`}
                  >
                    {s === "ALL"
                      ? "All"
                      : ADMIN_WAREHOUSE_STATUS_LABELS[s]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Header row */}
          {warehouses.isLoading ? null : warehouses.isError ? null : items.length === 0 ? null : (
            <div className="flex items-center justify-between px-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#475467] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someVisibleSelected;
                  }}
                  onChange={toggleAllVisible}
                  className="w-4 h-4 rounded border-[#D0D5DD] text-[#4F46E5] focus:ring-[#4F46E5] cursor-pointer"
                />
                Select all visible
              </label>
              <span className="text-xs text-[#667085]">
                {selected.size} selected
              </span>
            </div>
          )}

          {/* List */}
          <div className="border border-[#E5E7EB] rounded-xl overflow-hidden bg-white max-h-[360px] overflow-y-auto">
            {warehouses.isLoading ? (
              <WarehouseListSkeleton />
            ) : warehouses.isError ? (
              <div className="p-5">
                <ErrorPanel
                  title="Couldn't load warehouses"
                  onRetry={() => warehouses.refetch()}
                  isRetrying={warehouses.isFetching}
                />
              </div>
            ) : items.length === 0 ? (
              <EmptyState
                title="No warehouses match"
                body={
                  search.trim()
                    ? "Try a different search term or status filter."
                    : "No warehouses found for this status."
                }
              />
            ) : (
              <ul className="divide-y divide-[#F2F4F7]">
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

          {/* Footer */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={applyMutation.isPending}
              className="flex-1 px-4 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={
                applyMutation.isPending || selected.size === 0 || !commodity
              }
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] rounded-lg hover:bg-[#4338CA] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {applyMutation.isPending && (
                <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              )}
              {applyMutation.isPending
                ? "Applying…"
                : selected.size === 0
                ? "Select warehouses"
                : `Apply to ${selected.size} warehouse${
                    selected.size === 1 ? "" : "s"
                  }`}
            </button>
          </div>
        </div>
      </div>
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
  const tone = STATUS_TONES[warehouse.status] ?? STATUS_TONES.INACTIVE;
  const receiptCount = warehouse._count?.receipts;
  const subtitle =
    warehouse.location || warehouse.address || warehouse.state || "Unspecified location";
  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        className={`group w-full flex items-center gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
          selected ? "bg-[#F4F3FF]" : "hover:bg-[#FBFAFF]/70"
        }`}
      >
        <span
          className={`inline-flex items-center justify-center w-5 h-5 rounded-md border transition-colors ${
            selected
              ? "bg-[#4F46E5] border-[#4F46E5] text-white"
              : "bg-white border-[#D0D5DD] text-transparent group-hover:border-[#A5B4FC]"
          }`}
        >
          {selected && <TickCircle size={14} color="#fff" variant="Bold" />}
        </span>
        <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#EFF8FF] text-[#175CD3] flex-shrink-0">
          <Building size={16} color="currentColor" variant="Bold" />
        </span>
        <div className="flex-1 min-w-0 flex flex-col leading-tight">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-[#101828] truncate">
              {warehouse.name}
            </span>
            {warehouse.code && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#F2F4F7] text-[#475467] ring-1 ring-inset ring-[#E4E7EC]">
                {warehouse.code}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-[#667085]">
            <span className="truncate">{subtitle}</span>
            {typeof receiptCount === "number" && (
              <>
                <span className="w-1 h-1 rounded-full bg-[#D0D5DD]" />
                <span className="whitespace-nowrap">
                  {receiptCount} receipt{receiptCount === 1 ? "" : "s"}
                </span>
              </>
            )}
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ring-1 ring-inset ${tone.bg} ${tone.text} ${tone.ring}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${tone.dot}`} />
          {ADMIN_WAREHOUSE_STATUS_LABELS[warehouse.status]}
        </span>
      </button>
    </li>
  );
};

const WarehouseListSkeleton = () => (
  <ul className="divide-y divide-[#F2F4F7]">
    {Array.from({ length: 5 }).map((_, i) => (
      <li key={i} className="px-4 py-3 flex items-center gap-3">
        <Skeleton height={20} width={20} radius="sm" />
        <Skeleton height={36} width={36} radius="md" />
        <div className="flex-1 flex flex-col gap-1.5">
          <Skeleton height={12} width="50%" />
          <Skeleton height={10} width="35%" />
        </div>
        <Skeleton height={18} width={70} radius="xl" />
      </li>
    ))}
  </ul>
);

const EmptyState = ({ title, body }: { title: string; body: string }) => (
  <div className="p-8 flex flex-col items-center text-center gap-2">
    <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#F4F3FF] text-[#5925DC]">
      <Building size={16} color="currentColor" variant="Bold" />
    </span>
    <span className="text-sm font-semibold text-[#101828]">{title}</span>
    <span className="text-xs text-[#667085] max-w-xs">{body}</span>
  </div>
);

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
