"use client";

import { useMemo, useState } from "react";
import { Select, Skeleton, Tooltip } from "@mantine/core";
import {
  Add,
  Edit2,
  InfoCircle,
  Refresh,
  Warning2,
} from "iconsax-reactjs";

import { AddFeePolicyModal } from "./add-fee-policy-modal";
import {
  BILLING_FREQUENCY_LABELS,
  CURRENCY_SYMBOLS,
  STORAGE_FEE_TYPE_LABELS,
  STORAGE_FEE_TYPE_SHORT_LABELS,
  StorageFeeListParams,
  StorageFeePolicy,
} from "../../../api/types/storage-fees";
import { useAdminWarehouses } from "../../../hooks/admin-warehouses/use-admin-warehouses";
import { useGradingCommodities } from "../../../hooks/grading/use-grading-commodities";
import { useStorageFeePolicies } from "../../../hooks/storage-fees/use-storage-fee-policies";
import { useToggleStorageFeePolicy } from "../../../hooks/storage-fees/use-toggle-storage-fee-policy";

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

const formatRate = (policy: StorageFeePolicy) => {
  const symbol = CURRENCY_SYMBOLS[policy.currency] ?? "";
  const value = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(policy.rate);
  return `${symbol}${value}`;
};

export const StorageFeeSettings = () => {
  const [filters, setFilters] = useState<{
    warehouseId: string | null;
    commodityId: string | null;
    status: StatusFilter;
  }>({
    warehouseId: null,
    commodityId: null,
    status: "ALL",
  });
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editing, setEditing] = useState<StorageFeePolicy | null>(null);

  // Lists feeding the filters
  const warehouses = useAdminWarehouses({ limit: 200 });
  const commodities = useGradingCommodities();

  const params: StorageFeeListParams = useMemo(
    () => ({
      ...(filters.warehouseId ? { warehouseId: filters.warehouseId } : {}),
      ...(filters.commodityId ? { commodityId: filters.commodityId } : {}),
      ...(filters.status !== "ALL"
        ? { isActive: filters.status === "ACTIVE" ? "true" : "false" }
        : {}),
    }),
    [filters]
  );

  const policies = useStorageFeePolicies(params);
  const togglePolicy = useToggleStorageFeePolicy();

  const items = policies.data ?? [];

  const warehouseOptions =
    warehouses.data?.items.map((w) => ({ value: w.id, label: w.name })) ?? [];
  const commodityOptions =
    commodities.data?.map((c) => ({ value: c.id, label: c.name })) ?? [];

  // Build a quick id → name lookup so list rows render names even when the
  // API doesn't denormalise them in the response.
  const warehouseNameById = useMemo(() => {
    const map = new Map<string, string>();
    warehouses.data?.items.forEach((w) => map.set(w.id, w.name));
    return map;
  }, [warehouses.data]);
  const commodityNameById = useMemo(() => {
    const map = new Map<string, string>();
    commodities.data?.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [commodities.data]);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-xl font-semibold text-[#101828]">
            Storage Fee Configuration
          </h2>
          <p className="text-sm text-[#667085]">
            Define storage fee policies and payment rules per warehouse and
            commodity.
          </p>
        </div>
        <button
          onClick={() => setIsAddOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] rounded-lg hover:bg-[#4338CA] cursor-pointer transition-colors shadow-[0_4px_12px_-4px_rgba(79,70,229,0.45)]"
        >
          <Add size={16} color="#FFFFFF" />
          Add new fee policy
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-sm font-medium text-[#344054]">Filter</span>
        <Select
          placeholder="All warehouses"
          value={filters.warehouseId}
          onChange={(value) => setFilters({ ...filters, warehouseId: value })}
          data={warehouseOptions}
          disabled={warehouses.isLoading}
          clearable
          searchable
          nothingFoundMessage="No warehouses"
          classNames={{
            input: "!h-10 !rounded-lg border-[#D0D5DD] !w-52",
          }}
        />
        <Select
          placeholder="All commodities"
          value={filters.commodityId}
          onChange={(value) => setFilters({ ...filters, commodityId: value })}
          data={commodityOptions}
          disabled={commodities.isLoading}
          clearable
          searchable
          nothingFoundMessage="No commodities"
          classNames={{
            input: "!h-10 !rounded-lg border-[#D0D5DD] !w-52",
          }}
        />
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB]">
          {(["ALL", "ACTIVE", "INACTIVE"] as StatusFilter[]).map((s) => {
            const active = filters.status === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setFilters({ ...filters, status: s })}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-white text-[#101828] shadow-[0_1px_2px_rgba(16,24,40,0.06)]"
                    : "text-[#667085] hover:text-[#344054]"
                }`}
              >
                {s === "ALL" ? "All" : s === "ACTIVE" ? "Active" : "Inactive"}
              </button>
            );
          })}
        </div>
        {(filters.warehouseId ||
          filters.commodityId ||
          filters.status !== "ALL") && (
          <button
            type="button"
            onClick={() =>
              setFilters({
                warehouseId: null,
                commodityId: null,
                status: "ALL",
              })
            }
            className="text-xs font-semibold text-[#5925DC] hover:underline cursor-pointer"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Policies table state */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
        {policies.isLoading ? (
          <PoliciesTableSkeleton />
        ) : policies.isError ? (
          <div className="p-6">
            <ErrorPanel
              title="Couldn't load fee policies"
              onRetry={() => policies.refetch()}
              isRetrying={policies.isFetching}
            />
          </div>
        ) : items.length === 0 ? (
          <EmptyPolicies
            hasActiveFilters={
              !!filters.warehouseId ||
              !!filters.commodityId ||
              filters.status !== "ALL"
            }
            onClearFilters={() =>
              setFilters({
                warehouseId: null,
                commodityId: null,
                status: "ALL",
              })
            }
            onAdd={() => setIsAddOpen(true)}
          />
        ) : (
          <PoliciesTable
            policies={items}
            warehouseNameById={warehouseNameById}
            commodityNameById={commodityNameById}
            togglingId={
              togglePolicy.isPending ? togglePolicy.variables?.id ?? null : null
            }
            onEdit={(p) => setEditing(p)}
            onToggle={(p) =>
              togglePolicy.mutate({ id: p.id, activate: !p.isActive })
            }
          />
        )}
      </div>

      {/* Modals */}
      <AddFeePolicyModal
        opened={isAddOpen}
        onClose={() => setIsAddOpen(false)}
      />
      <AddFeePolicyModal
        opened={Boolean(editing)}
        onClose={() => setEditing(null)}
        policy={editing}
      />
    </div>
  );
};

/* ───────────────────────── Sub-components ───────────────────────── */

const PoliciesTable = ({
  policies,
  warehouseNameById,
  commodityNameById,
  togglingId,
  onEdit,
  onToggle,
}: {
  policies: StorageFeePolicy[];
  warehouseNameById: Map<string, string>;
  commodityNameById: Map<string, string>;
  togglingId: string | null;
  onEdit: (p: StorageFeePolicy) => void;
  onToggle: (p: StorageFeePolicy) => void;
}) => (
  <div className="w-full min-w-0 overflow-x-auto">
    <table className="w-full min-w-[900px]">
      <thead>
        <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
          <Th>Fee Type</Th>
          <Th>Warehouse</Th>
          <Th>Commodity</Th>
          <Th align="right">Rate</Th>
          <Th>Billing</Th>
          <Th align="right">Grace</Th>
          <Th align="right">Late Penalty</Th>
          <Th>Status</Th>
          <Th align="right">Action</Th>
        </tr>
      </thead>
      <tbody>
        {policies.map((p) => {
          const warehouseName =
            p.warehouseName ||
            (p.warehouseId
              ? warehouseNameById.get(p.warehouseId) ?? "Unknown"
              : "All warehouses");
          const commodityName =
            p.commodityName ||
            (p.commodityId
              ? commodityNameById.get(p.commodityId) ?? "Unknown"
              : "All commodities");
          const isToggling = togglingId === p.id;
          return (
            <tr
              key={p.id}
              className="border-b last:border-b-0 border-[#E5E7EB] hover:bg-[#FBFAFF]/50 transition-colors"
            >
              <td
                className="py-3 px-4 text-sm font-medium text-[#101828]"
                title={STORAGE_FEE_TYPE_LABELS[p.feeType] ?? p.feeType}
              >
                {STORAGE_FEE_TYPE_SHORT_LABELS[p.feeType] ??
                  STORAGE_FEE_TYPE_LABELS[p.feeType] ??
                  p.feeType}
              </td>
              <td className="py-3 px-4 text-sm text-[#475467]">
                {p.warehouseId ? (
                  warehouseName
                ) : (
                  <ScopeChip label="All warehouses" />
                )}
              </td>
              <td className="py-3 px-4 text-sm text-[#475467]">
                {p.commodityId ? (
                  commodityName
                ) : (
                  <ScopeChip label="All commodities" />
                )}
              </td>
              <td className="py-3 px-4 text-sm text-[#101828] font-semibold text-right tabular-nums">
                {formatRate(p)}
              </td>
              <td className="py-3 px-4 text-sm text-[#475467]">
                {BILLING_FREQUENCY_LABELS[p.billingFrequency] ??
                  p.billingFrequency}
              </td>
              <td className="py-3 px-4 text-sm text-[#475467] text-right tabular-nums">
                {typeof p.gracePeriodDays === "number"
                  ? `${p.gracePeriodDays} day${p.gracePeriodDays === 1 ? "" : "s"}`
                  : "—"}
              </td>
              <td className="py-3 px-4 text-sm text-[#475467] text-right tabular-nums">
                {typeof p.latePenaltyPct === "number"
                  ? `${p.latePenaltyPct}%`
                  : "—"}
              </td>
              <td className="py-3 px-4">
                <StatusPill isActive={p.isActive} />
              </td>
              <td className="py-3 px-3 text-right">
                <div className="inline-flex items-center gap-1">
                  <Tooltip label="Edit policy" withArrow color="dark">
                    <button
                      type="button"
                      onClick={() => onEdit(p)}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#3850d9] hover:bg-[#F4F3FF] cursor-pointer transition-colors disabled:opacity-50"
                      aria-label="Edit policy"
                      disabled={isToggling}
                    >
                      <Edit2 size={15} color="currentColor" />
                    </button>
                  </Tooltip>
                  <button
                    type="button"
                    onClick={() => onToggle(p)}
                    disabled={isToggling}
                    className={`inline-flex items-center justify-center gap-1.5 min-w-[100px] px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors ${
                      p.isActive
                        ? "text-[#B42318] bg-[#FEF3F2] hover:bg-[#FEE4E2] ring-1 ring-inset ring-[#FECDCA]"
                        : "text-white bg-[#16A34A] hover:bg-[#15803D]"
                    }`}
                  >
                    {isToggling && (
                      <span
                        className={`inline-block w-3 h-3 rounded-full border-2 ${
                          p.isActive
                            ? "border-[#B42318]/30 border-t-[#B42318]"
                            : "border-white/40 border-t-white"
                        } animate-spin`}
                      />
                    )}
                    {p.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

const Th = ({
  children,
  align = "left",
}: {
  children: React.ReactNode;
  align?: "left" | "right";
}) => (
  <th
    className={`py-3 px-4 text-${align} text-xs font-medium text-[#667085] whitespace-nowrap`}
  >
    {children}
  </th>
);

const StatusPill = ({ isActive }: { isActive: boolean }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ring-1 ring-inset ${
      isActive
        ? "bg-[#ECFDF3] text-[#067647] ring-[#ABEFC6]"
        : "bg-[#F2F4F7] text-[#475467] ring-[#E4E7EC]"
    }`}
  >
    <span
      className={`w-1.5 h-1.5 rounded-full ${
        isActive ? "bg-[#12B76A]" : "bg-[#98A2B3]"
      }`}
    />
    {isActive ? "Active" : "Inactive"}
  </span>
);

const ScopeChip = ({ label }: { label: string }) => (
  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#F4F3FF] text-[#5925DC] ring-1 ring-inset ring-[#E9D7FE]">
    {label}
  </span>
);

const PoliciesTableSkeleton = () => (
  <div className="p-4 flex flex-col gap-3">
    {Array.from({ length: 4 }).map((_, i) => (
      <div key={i} className="flex items-center gap-3">
        <Skeleton height={14} width={110} />
        <Skeleton height={14} width={130} />
        <Skeleton height={14} width={100} />
        <Skeleton height={14} width={70} />
        <Skeleton height={14} width={80} />
        <Skeleton height={14} width={60} />
        <Skeleton height={14} width={60} />
        <Skeleton height={18} width={70} radius="xl" />
        <Skeleton height={28} width={100} radius="md" className="ml-auto" />
      </div>
    ))}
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
      <span className="text-xs text-[#B42318]/80">
        Please retry — if the problem persists, contact support.
      </span>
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

const EmptyPolicies = ({
  hasActiveFilters,
  onClearFilters,
  onAdd,
}: {
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  onAdd: () => void;
}) => (
  <div className="p-10 flex flex-col items-center text-center gap-3">
    <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#F4F3FF] text-[#5925DC]">
      <InfoCircle size={22} color="currentColor" variant="Bold" />
    </span>
    <div>
      <h3 className="text-base font-semibold text-[#101828]">
        {hasActiveFilters ? "No policies match your filters" : "No fee policies yet"}
      </h3>
      <p className="text-sm text-[#667085] max-w-sm">
        {hasActiveFilters
          ? "Adjust the filters above or clear them to see every policy."
          : "Add your first storage fee policy to start billing storage. Each policy can target a specific warehouse, commodity, or apply broadly."}
      </p>
    </div>
    <div className="flex items-center gap-2">
      {hasActiveFilters && (
        <button
          onClick={onClearFilters}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
        >
          Clear filters
        </button>
      )}
      <button
        onClick={onAdd}
        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] rounded-lg hover:bg-[#4338CA] cursor-pointer transition-colors"
      >
        <Add size={16} color="#fff" />
        Add fee policy
      </button>
    </div>
  </div>
);
