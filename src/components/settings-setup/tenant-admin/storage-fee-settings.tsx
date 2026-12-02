"use client";

import { useMemo, useState } from "react";
import { Tooltip } from "@mantine/core";
import { Add, Edit2 } from "iconsax-reactjs";

import { AddFeePolicyModal } from "./add-fee-policy-modal";
import { ConfirmActionModal } from "../../managers/confirm-action-modal";
import { PanelHeader } from "./panel-parts";
import { Button } from "../../ui/mantine/button";
import { Toolbar } from "../../ui/page";
import { Column, DataTable } from "../../ui/data-table";
import { ClearFilters, FilterMenu } from "../../ui/filters";
import { StatusBadge } from "../../ui/status-badge";
import { gray } from "../../ui/tokens";
import {
  BILLING_FREQUENCY_LABELS,
  CURRENCY_SYMBOLS,
  STORAGE_FEE_TYPE_LABELS,
  STORAGE_FEE_TYPE_SHORT_LABELS,
  StorageFeeListParams,
  StorageFeePolicy,
} from "../../../api/types/storage-fees";
import { MAX_PAGE_SIZE } from "../../../api/types/common";
import { useAdminWarehouses } from "../../../hooks/admin-warehouses/use-admin-warehouses";
import { useGradingCommodities } from "../../../hooks/grading/use-grading-commodities";
import { useStorageFeePolicies } from "../../../hooks/storage-fees/use-storage-fee-policies";
import { useToggleStorageFeePolicy } from "../../../hooks/storage-fees/use-toggle-storage-fee-policy";

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
];

const EMPTY_FILTERS = {
  warehouseId: null as string | null,
  commodityId: null as string | null,
  status: "ALL" as StatusFilter,
};

const formatRate = (policy: StorageFeePolicy) => {
  const symbol = CURRENCY_SYMBOLS[policy.currency] ?? "";
  const value = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(policy.rate);
  return `${symbol}${value}`;
};

const ScopeAll = ({ label }: { label: string }) => (
  <span className="text-gray-500">{label}</span>
);

export const StorageFeeSettings = () => {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editing, setEditing] = useState<StorageFeePolicy | null>(null);
  // Without an active policy, deposits there can't be priced, so turning
  // one off is confirmed first (R-34).
  const [deactivating, setDeactivating] = useState<StorageFeePolicy | null>(
    null,
  );

  // Lists feeding the filters
  const warehouses = useAdminWarehouses({ limit: MAX_PAGE_SIZE });
  const commodities = useGradingCommodities();

  const params: StorageFeeListParams = useMemo(
    () => ({
      ...(filters.warehouseId ? { warehouseId: filters.warehouseId } : {}),
      ...(filters.commodityId ? { commodityId: filters.commodityId } : {}),
      ...(filters.status !== "ALL"
        ? { isActive: filters.status === "ACTIVE" ? "true" : "false" }
        : {}),
    }),
    [filters],
  );

  const policies = useStorageFeePolicies(params);
  const togglePolicy = useToggleStorageFeePolicy();
  const togglingId = togglePolicy.isPending
    ? (togglePolicy.variables?.id ?? null)
    : null;

  const warehouseOptions = useMemo(
    () => [
      { value: "", label: "All warehouses" },
      ...(warehouses.data?.items.map((w) => ({
        value: w.id,
        label: w.name,
      })) ?? []),
    ],
    [warehouses.data],
  );
  const commodityOptions = useMemo(
    () => [
      { value: "", label: "All commodities" },
      ...(commodities.data?.map((c) => ({ value: c.id, label: c.name })) ?? []),
    ],
    [commodities.data],
  );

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

  const hasFilters =
    !!filters.warehouseId || !!filters.commodityId || filters.status !== "ALL";

  /** "Maize at Funtua", "all commodities at all warehouses" and so on. */
  const policyScope = (p: StorageFeePolicy) => {
    const commodity = p.commodityId
      ? p.commodityName || commodityNameById.get(p.commodityId) || "a commodity"
      : "all commodities";
    const warehouse = p.warehouseId
      ? p.warehouseName || warehouseNameById.get(p.warehouseId) || "a warehouse"
      : "all warehouses";
    return `${commodity} at ${warehouse}`;
  };

  const columns: Column<StorageFeePolicy>[] = [
    {
      key: "rate",
      header: "Rate",
      cell: (p) => (
        <span
          className="whitespace-nowrap"
          title={STORAGE_FEE_TYPE_LABELS[p.feeType] ?? p.feeType}
        >
          <span className="font-medium text-gray-900 tabular-nums">
            {formatRate(p)}
          </span>{" "}
          <span className="text-gray-500">
            {STORAGE_FEE_TYPE_SHORT_LABELS[p.feeType] ??
              STORAGE_FEE_TYPE_LABELS[p.feeType] ??
              p.feeType}
          </span>
        </span>
      ),
    },
    {
      key: "warehouse",
      header: "Warehouse",
      className: "whitespace-nowrap",
      cell: (p) =>
        p.warehouseId ? (
          p.warehouseName || warehouseNameById.get(p.warehouseId) || "Unknown"
        ) : (
          <ScopeAll label="All warehouses" />
        ),
    },
    {
      key: "commodity",
      header: "Commodity",
      className: "whitespace-nowrap",
      cell: (p) =>
        p.commodityId ? (
          p.commodityName || commodityNameById.get(p.commodityId) || "Unknown"
        ) : (
          <ScopeAll label="All commodities" />
        ),
    },
    {
      key: "billing",
      header: "Billing",
      hideOnMobile: true,
      cell: (p) =>
        BILLING_FREQUENCY_LABELS[p.billingFrequency] ?? p.billingFrequency,
    },
    {
      key: "grace",
      header: "Grace",
      align: "right",
      hideOnMobile: true,
      cell: (p) =>
        typeof p.gracePeriodDays === "number"
          ? `${p.gracePeriodDays} day${p.gracePeriodDays === 1 ? "" : "s"}`
          : "—",
    },
    {
      key: "penalty",
      header: "Late penalty",
      align: "right",
      hideOnMobile: true,
      cell: (p) =>
        typeof p.latePenaltyPct === "number" ? `${p.latePenaltyPct}%` : "—",
    },
    {
      key: "status",
      header: "Status",
      cell: (p) => <StatusBadge status={p.isActive ? "ACTIVE" : "INACTIVE"} />,
    },
    {
      key: "actions",
      header: (
        // `relative` keeps the absolutely-positioned sr-only label inside
        // the table's scroll box so it can't widen the page.
        <span className="relative">
          <span className="sr-only">Actions</span>
        </span>
      ),
      align: "right",
      cell: (p) => {
        const isToggling = togglingId === p.id;
        return (
          <div className="inline-flex items-center gap-1">
            <Tooltip label="Edit policy" withArrow>
              <button
                type="button"
                onClick={() => setEditing(p)}
                disabled={isToggling}
                aria-label="Edit policy"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40"
              >
                <Edit2 size={16} color={gray[600]} />
              </button>
            </Tooltip>
            <Button
              variant="subtle"
              size="xs"
              loading={isToggling}
              onClick={() =>
                p.isActive
                  ? setDeactivating(p)
                  : togglePolicy.mutate({ id: p.id, activate: true })
              }
              className="min-w-24"
            >
              {p.isActive ? "Deactivate" : "Activate"}
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PanelHeader
        title="Storage fees"
        description="Set storage fee policies and payment rules per warehouse and commodity."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsAddOpen(true)}
            leftSection={<Add size={16} color="#fff" />}
          >
            Add fee policy
          </Button>
        }
      />

      <section className="flex flex-col gap-3">
        <Toolbar>
          <FilterMenu
            label="Warehouse"
            options={warehouseOptions}
            value={filters.warehouseId ?? ""}
            onChange={(v) => setFilters({ ...filters, warehouseId: v || null })}
          />
          <FilterMenu
            label="Commodity"
            options={commodityOptions}
            value={filters.commodityId ?? ""}
            onChange={(v) => setFilters({ ...filters, commodityId: v || null })}
          />
          <FilterMenu
            label="Status"
            options={STATUS_OPTIONS}
            value={filters.status === "ALL" ? "" : filters.status}
            onChange={(v) =>
              setFilters({ ...filters, status: (v || "ALL") as StatusFilter })
            }
          />
          {hasFilters && (
            <ClearFilters onClick={() => setFilters(EMPTY_FILTERS)} />
          )}
        </Toolbar>

        <DataTable
          columns={columns}
          rows={policies.data}
          getRowId={(p) => p.id}
          loading={policies.isLoading}
          error={policies.isError}
          onRetry={() => policies.refetch()}
          minWidth={640}
          skeletonRows={4}
          empty={
            hasFilters
              ? {
                  title: "No policies match these filters",
                  description:
                    "Try a different warehouse, commodity or status, or clear the filters.",
                  action: (
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => setFilters(EMPTY_FILTERS)}
                    >
                      Clear filters
                    </Button>
                  ),
                }
              : {
                  title: "No fee policies yet",
                  description:
                    "Add a storage fee policy to start billing storage. A policy can target one warehouse, one commodity, or apply to all of them.",
                  action: (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setIsAddOpen(true)}
                      leftSection={<Add size={16} color="#fff" />}
                    >
                      Add fee policy
                    </Button>
                  ),
                }
          }
        />
      </section>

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
      <ConfirmActionModal
        opened={Boolean(deactivating)}
        tone="warning"
        title="Deactivate this fee policy?"
        description={
          deactivating ? (
            <>
              It covers{" "}
              <span className="font-medium text-gray-700">
                {policyScope(deactivating)}
              </span>
              . Unless another active policy covers them, new deposits there
              can&apos;t be recorded and withdrawals can&apos;t be priced until
              you activate one.
            </>
          ) : null
        }
        confirmLabel="Deactivate"
        pendingLabel="Deactivating…"
        isPending={togglePolicy.isPending}
        onCancel={() => setDeactivating(null)}
        onConfirm={() => {
          if (!deactivating) return;
          togglePolicy.mutate(
            { id: deactivating.id, activate: false },
            { onSuccess: () => setDeactivating(null) },
          );
        }}
      />
    </div>
  );
};
