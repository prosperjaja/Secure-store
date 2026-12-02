"use client";

import { useMemo, useState } from "react";
import { TextInput } from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { useDebouncedValue } from "@mantine/hooks";
import { Calendar, DocumentDownload } from "iconsax-reactjs";

import {
  ADMIN_TRANSACTION_TYPE_LABELS,
  AdminTransactionListParams,
  AdminTransactionType,
} from "../../../api/types/admin-transactions";
import { useAdminTransactions } from "../../../hooks/admin-transactions/use-admin-transactions";
import { MAX_PAGE_SIZE } from "../../../api/types/common";
import { useAdminWarehouses } from "../../../hooks/admin-warehouses/use-admin-warehouses";
import { PillTabs } from "../../shared/collateral-ui";
import { Page, PageHeader, Toolbar } from "../../ui/page";
import { ClearFilters, FilterMenu, SearchField } from "../../ui/filters";
import { gray } from "../../ui/tokens";
import { AdminTransactionTable } from "./transaction-table";
import { Button } from "../../ui/mantine/button";
import { adminTransactionRoutes } from "../../../api/endpoints/admin-transactions";
import { notifyError, notifySuccess } from "../../../lib/notifications";

type TypeTab = "ALL" | AdminTransactionType;

const TABS: { key: TypeTab; label: string }[] = [
  { key: "ALL", label: "All" },
  ...(
    Object.entries(ADMIN_TRANSACTION_TYPE_LABELS) as [
      AdminTransactionType,
      string,
    ][]
  ).map(([key, label]) => ({ key, label: `${label}s` })),
];

const PAGE_LIMIT = 10;

const toIsoDate = (d: Date | null): string | undefined => {
  if (!d) return undefined;
  const year = d.getFullYear();
  const month = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/** Filter inputs sit in the toolbar at the kit's 36px control height. */
const controlClass = {
  input: "!h-9 !min-h-9 !rounded-lg !text-sm",
};

export const TenantAdminTransactionReports = () => {
  const [activeTab, setActiveTab] = useState<TypeTab>("ALL");
  const [warehouseId, setWarehouseId] = useState<string | null>(null);
  const [clientId, setClientId] = useState<string>("");
  const [from, setFrom] = useState<Date | null>(null);
  const [to, setTo] = useState<Date | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search.trim(), 300);
  const [page, setPage] = useState(1);

  const warehouses = useAdminWarehouses({ limit: MAX_PAGE_SIZE });

  // Searched on the server, across every page (R-17).
  const params: AdminTransactionListParams = useMemo(
    () => ({
      ...(activeTab !== "ALL" ? { type: activeTab } : {}),
      ...(warehouseId ? { warehouseId } : {}),
      ...(clientId.trim() ? { clientId: clientId.trim() } : {}),
      ...(from ? { from: toIsoDate(from) } : {}),
      ...(to ? { to: toIsoDate(to) } : {}),
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      page,
      limit: PAGE_LIMIT,
    }),
    [activeTab, warehouseId, clientId, from, to, debouncedSearch, page],
  );

  const transactions = useAdminTransactions(params);

  const meta = transactions.data?.meta;
  const totalPages = meta?.totalPages ?? 1;

  const warehouseOptions = [
    { value: "", label: "All" },
    ...(warehouses.data?.items.map((w) => ({ value: w.id, label: w.name })) ??
      []),
  ];

  const hasActiveFilters =
    activeTab !== "ALL" ||
    Boolean(warehouseId) ||
    Boolean(clientId.trim()) ||
    Boolean(from) ||
    Boolean(to) ||
    Boolean(search.trim());

  const resetFilters = () => {
    setActiveTab("ALL");
    setWarehouseId(null);
    setClientId("");
    setFrom(null);
    setTo(null);
    setSearch("");
    setPage(1);
  };

  const calendarIcon = <Calendar size={14} color={gray[500]} />;

  // The whole filtered set as a file, not just this page.
  const [exporting, setExporting] = useState(false);
  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await adminTransactionRoutes.exportCsv({
        ...(activeTab !== "ALL" ? { type: activeTab } : {}),
        ...(warehouseId ? { warehouseId } : {}),
        ...(from ? { from: toIsoDate(from) } : {}),
        ...(to ? { to: toIsoDate(to) } : {}),
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      });
      const url = URL.createObjectURL(
        new Blob([res.data], { type: "text/csv" })
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `transactions-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      notifySuccess("Transactions exported.", "Export ready");
    } catch (err) {
      notifyError(err, "Couldn't export transactions");
    } finally {
      setExporting(false);
    }
  };

  return (
    <Page>
      <PageHeader
        eyebrow="Tenant admin"
        title="Transaction reports"
        description="Deposits, withdrawals, loans and trades across every warehouse in your tenant."
        actions={
          <Button
            variant="default"
            size="md"
            leftSection={<DocumentDownload size={16} color={gray[600]} />}
            loading={exporting}
            onClick={handleExport}
          >
            Export CSV
          </Button>
        }
      />

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-base font-semibold tracking-tight text-gray-900">
            Transactions
          </h2>
          {typeof meta?.total === "number" && (
            <span className="text-sm text-gray-500 tabular-nums">
              {meta.total.toLocaleString()}
            </span>
          )}
        </div>

        <PillTabs
          tabs={TABS}
          active={activeTab}
          onChange={(key) => {
            setActiveTab(key);
            setPage(1);
          }}
          layoutId="ta-transactions-type-tabs"
        />

        <Toolbar
          actions={
            <>
              <FilterMenu
                label={
                  warehouses.isLoading ? "Loading warehouses…" : "Warehouse"
                }
                options={warehouseOptions}
                value={warehouseId ?? ""}
                onChange={(v) => {
                  setWarehouseId(v || null);
                  setPage(1);
                }}
              />
              <div className="flex w-full gap-2 sm:w-auto">
                <DateInput
                  aria-label="From date"
                  placeholder="From"
                  value={from}
                  onChange={(v) => {
                    setFrom(v ? new Date(v as unknown as string) : null);
                    setPage(1);
                  }}
                  valueFormat="D MMM YYYY"
                  leftSection={calendarIcon}
                  clearable
                  classNames={{
                    root: "min-w-0 flex-1 sm:w-36 sm:flex-none",
                    ...controlClass,
                  }}
                />
                <DateInput
                  aria-label="To date"
                  placeholder="To"
                  value={to}
                  onChange={(v) => {
                    setTo(v ? new Date(v as unknown as string) : null);
                    setPage(1);
                  }}
                  valueFormat="D MMM YYYY"
                  leftSection={calendarIcon}
                  clearable
                  classNames={{
                    root: "min-w-0 flex-1 sm:w-36 sm:flex-none",
                    ...controlClass,
                  }}
                />
              </div>
              {hasActiveFilters && <ClearFilters onClick={resetFilters} />}
            </>
          }
        >
          <SearchField
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search reference, client, commodity"
          />
          <TextInput
            aria-label="Client ID"
            placeholder="Client ID"
            value={clientId}
            onChange={(e) => {
              setClientId(e.target.value);
              setPage(1);
            }}
            classNames={{ root: "w-full sm:w-40", ...controlClass }}
          />
        </Toolbar>

        <AdminTransactionTable
          transactions={transactions.data?.items ?? []}
          isLoading={transactions.isLoading}
          isError={transactions.isError}
          onRetry={() => transactions.refetch()}
          page={page}
          totalPages={totalPages}
          total={meta?.total}
          onPageChange={setPage}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={resetFilters}
        />
      </section>
    </Page>
  );
};
