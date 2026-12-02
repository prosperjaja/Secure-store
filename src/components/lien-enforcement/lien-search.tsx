"use client";

import { useMemo } from "react";
import clsx from "clsx";
import { useDebouncedValue } from "@mantine/hooks";
import { ArrowRight2, Judge, Lock1, MoneyRecive } from "iconsax-reactjs";

import { AdminLienItem } from "@/src/api/types/admin-liens";
import { useGlobalOverview } from "@/src/hooks/admin-global/use-platform";
import {
  useAdminLiens,
  useLienFilterOptions,
} from "@/src/hooks/admin-liens/use-admin-liens";
import { formatDate, formatQtyUnit } from "@/src/lib/format";
import { formatNaira } from "../financier-dashboard/money";
import { PillTabs } from "../shared/collateral-ui";
import { Column, DataTable } from "../ui/data-table";
import { ClearFilters, FilterMenu, SearchField } from "../ui/filters";
import { Page, PageHeader, Toolbar } from "../ui/page";
import { StatCard, StatGrid } from "../ui/stat-card";
import { StatusBadge } from "../ui/status-badge";
import { brand, gray } from "../ui/tokens";
import {
  LIEN_STATUS_TABS,
  LienFilters,
  LienStatusTab,
  NO_LIEN_FILTERS,
} from "./parts";
import { UnpricedLiensNote } from "./unpriced-liens-note";

const PAGE_SIZE = 20;
/** The backend refuses a longer search. */
const MAX_SEARCH = 100;

/** Fully released liens hold nothing: show what they held, quietly. */
const HeldCell = ({ l }: { l: AdminLienItem }) =>
  Number(l.remainingQuantity) === 0 ? (
    <div className="flex flex-col items-end">
      <span className="text-gray-500">{formatQtyUnit(l.quantity, l.unit)}</span>
      <span className="text-xs text-gray-400">released</span>
    </div>
  ) : (
    <div className="flex flex-col items-end">
      <span className="font-medium text-gray-900">
        {formatQtyUnit(l.remainingQuantity, l.unit)}
      </span>
      {Number(l.remainingQuantity) !== Number(l.quantity) && (
        <span className="text-xs text-gray-500">
          of {formatQtyUnit(l.quantity, l.unit)}
        </span>
      )}
    </div>
  );

const columns: Column<AdminLienItem>[] = [
  {
    key: "receipt",
    header: "Receipt",
    cell: (l) => (
      <div className="flex min-w-0 flex-col items-start gap-0.5">
        <span className="whitespace-nowrap font-medium text-gray-900 tabular-nums">
          {l.receiptNumber}
        </span>
        <span className="text-xs text-gray-500">{l.commodity}</span>
        {/* Phones show one column: the parties and status ride here. */}
        <span className="mt-1.5 flex w-full min-w-0 max-w-[260px] flex-col md:hidden">
          <span className="truncate text-sm text-gray-900">
            {l.client.name}
          </span>
          <span className="truncate text-xs text-gray-500">
            {l.financierOrg.name}
          </span>
        </span>
        <span className="mt-1.5 md:hidden">
          <StatusBadge status={l.status} />
        </span>
      </div>
    ),
  },
  {
    key: "parties",
    header: "Client and bank",
    hideOnMobile: true,
    cell: (l) => (
      <div className="flex min-w-0 max-w-[240px] flex-col">
        <span className="truncate text-gray-900">{l.client.name}</span>
        <span className="truncate text-xs text-gray-500">
          {l.financierOrg.name}
        </span>
      </div>
    ),
  },
  {
    key: "organisation",
    header: "Organisation",
    hideOnMobile: true,
    cell: (l) => (
      <div className="flex min-w-0 max-w-[240px] flex-col">
        <span className="truncate text-gray-900">{l.tenant.name}</span>
        <span className="truncate text-xs text-gray-500">
          {l.warehouse.name}
        </span>
      </div>
    ),
  },
  {
    key: "held",
    header: "Under lien",
    align: "right",
    hideOnMobile: true,
    className: "whitespace-nowrap",
    cell: (l) => <HeldCell l={l} />,
  },
  {
    key: "placed",
    header: "Placed",
    hideOnMobile: true,
    className: "whitespace-nowrap",
    cell: (l) => (
      <span className="text-gray-500">{formatDate(l.placedAt)}</span>
    ),
  },
  {
    key: "status",
    header: "Status",
    hideOnMobile: true,
    cell: (l) => <StatusBadge status={l.status} />,
  },
  {
    key: "open",
    header: (
      // `relative` keeps the absolutely-positioned sr-only label inside
      // the table's scroll box so it can't widen the page.
      <span className="relative">
        <span className="sr-only">Open</span>
      </span>
    ),
    align: "right",
    className: "relative w-10",
    cell: () => (
      <ArrowRight2 size={16} color={gray[400]} className="ml-auto" />
    ),
  },
];

type Props = {
  filters: LienFilters;
  /** Any change other than `page` goes back to page 1. */
  onFiltersChange: (next: Partial<LienFilters>) => void;
  onOpen: (lien: AdminLienItem) => void;
};

/**
 * Lien search across every organisation: find a lien by receipt number,
 * client, bank or lien ID, narrow by status, bank or organisation, and open
 * it to review or force-release it.
 */
export const LienSearch = ({ filters, onFiltersChange, onOpen }: Props) => {
  const [search] = useDebouncedValue(
    filters.search.trim().slice(0, MAX_SEARCH),
    300,
  );

  const params = useMemo(
    () => ({
      ...(search ? { search } : {}),
      ...(filters.status !== "ALL" ? { status: filters.status } : {}),
      ...(filters.bankId ? { financierOrgId: filters.bankId } : {}),
      ...(filters.orgId ? { tenantId: filters.orgId } : {}),
      page: filters.page,
      limit: PAGE_SIZE,
    }),
    [search, filters.status, filters.bankId, filters.orgId, filters.page],
  );

  const liensQuery = useAdminLiens(params);
  const overviewQuery = useGlobalOverview();
  const forcedQuery = useAdminLiens({ status: "FORCE_RELEASED", limit: 1 });
  const { banks, organisations } = useLienFilterOptions();

  const collateral = overviewQuery.data?.collateral;
  const forcedTotal = forcedQuery.data?.total;
  const hasFilters =
    filters.search.trim() !== "" ||
    filters.status !== "ALL" ||
    filters.bankId !== "" ||
    filters.orgId !== "";
  // Filters changed and the new page is on its way: dim the old rows.
  const refreshing = liensQuery.isFetching && liensQuery.isPlaceholderData;

  const clearFilters = () => onFiltersChange(NO_LIEN_FILTERS);

  return (
    <Page>
      <PageHeader
        eyebrow="Platform"
        title="Lien enforcement"
        description="Search every lien on the platform. Force-release one only when a court orders it and the bank won't act. Every use is permanently audited."
      />

      <StatGrid columns={3}>
        <StatCard
          label="Active liens"
          value={
            overviewQuery.isError
              ? "—"
              : (collateral?.activeLiens ?? 0).toLocaleString()
          }
          caption="holding goods, in every organisation"
          loading={overviewQuery.isLoading}
          icon={<Lock1 size={16} color={brand[700]} />}
        />
        <StatCard
          label="Under lien"
          value={
            overviewQuery.isError
              ? "—"
              : formatNaira(collateral?.totalLienedValue)
          }
          caption={
            collateral?.unpricedLiens ? (
              <UnpricedLiensNote count={collateral.unpricedLiens} />
            ) : (
              "at today's reference prices"
            )
          }
          loading={overviewQuery.isLoading}
          icon={<MoneyRecive size={16} color={brand[700]} />}
        />
        <StatCard
          label="Force releases"
          value={
            forcedQuery.isError ? "—" : (forcedTotal ?? 0).toLocaleString()
          }
          caption="court-ordered, all time"
          loading={forcedQuery.isLoading}
          icon={<Judge size={16} color={brand[700]} />}
          // Two to a row below lg: this one takes a row of its own.
          className="col-span-2 lg:col-span-1"
          // Opens the list of them, when there are any.
          onClick={
            forcedTotal
              ? () => onFiltersChange({ status: "FORCE_RELEASED" })
              : undefined
          }
        />
      </StatGrid>

      <section className="flex flex-col gap-3">
        <PillTabs
          layoutId="lien-enforcement-status"
          tabs={LIEN_STATUS_TABS}
          active={filters.status}
          onChange={(status: LienStatusTab) => onFiltersChange({ status })}
        />

        <Toolbar
          actions={
            <>
              {banks.length > 0 && (
                <FilterMenu
                  label="Bank"
                  options={[{ value: "", label: "All banks" }, ...banks]}
                  value={filters.bankId}
                  onChange={(bankId) => onFiltersChange({ bankId })}
                />
              )}
              {organisations.length > 0 && (
                <FilterMenu
                  label="Organisation"
                  options={[
                    { value: "", label: "All organisations" },
                    ...organisations,
                  ]}
                  value={filters.orgId}
                  onChange={(orgId) => onFiltersChange({ orgId })}
                />
              )}
              {hasFilters && <ClearFilters onClick={clearFilters} />}
            </>
          }
        >
          <SearchField
            value={filters.search}
            onChange={(v) => onFiltersChange({ search: v })}
            placeholder="Search receipt number, client, bank or lien ID"
            className="sm:w-96"
          />
        </Toolbar>

        <div
          className={clsx(
            "transition-opacity duration-200",
            refreshing && "opacity-60",
          )}
          aria-busy={refreshing || undefined}
        >
          <DataTable
            columns={columns}
            rows={liensQuery.data?.items}
            getRowId={(l) => l.id}
            loading={liensQuery.isLoading}
            error={liensQuery.isError && !liensQuery.data}
            onRetry={() => liensQuery.refetch()}
            onRowClick={onOpen}
            minWidth={320}
            empty={
              hasFilters
                ? {
                    title: "No liens match",
                    description:
                      "Check the receipt number or name, or clear the filters to see every lien.",
                    action: <ClearFilters onClick={clearFilters} />,
                  }
                : {
                    title: "No liens yet",
                    description:
                      "A lien appears here when a bank accepts a client's pledge.",
                  }
            }
            pagination={{
              page: filters.page,
              totalPages: liensQuery.data?.totalPages ?? 1,
              total: liensQuery.data?.total,
              onChange: (page) => onFiltersChange({ page }),
            }}
          />
        </div>
      </section>
    </Page>
  );
};
