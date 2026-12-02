"use client";

import { useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { Add } from "iconsax-reactjs";

import { CommodityOverviewCards } from "./overview-cards";
import { Button } from "../ui/mantine/button";
import { Page, PageHeader, Toolbar } from "../ui/page";
import { Column, DataTable } from "../ui/data-table";
import { ClearFilters, FilterMenu, SearchField } from "../ui/filters";
import { StatusBadge } from "../ui/status-badge";
import { useDrawerContext } from "../providers/drawer-provider";
import { DepositCommodityForm } from "../client-details/deposit-commodity-form";
import { ReceiptDetailDrawer } from "../client-details/receipt-detail-modal";
import { useUrlParam } from "../../hooks/use-url-param";
import { useWmCommodities } from "../../hooks/wm/use-wm-commodities";
import { useWmCommodityReceipts } from "../../hooks/wm/use-wm-commodity-receipts";
import { useWmCommodityStats } from "../../hooks/wm/use-wm-commodity-stats";
import { WmCommodityReceipt } from "../../api/types/wm";
import { formatDate, formatQtyUnit } from "../../lib/format";
import { useUrlAction } from "../../hooks/use-url-action";

const PAGE_SIZE = 10;

/** `?status=` groups the endpoint understands (see listCommodityReceipts). */
const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "ACTIVE", label: "Available" },
  { value: "LIENED", label: "On hold" },
  { value: "CANCELLED", label: "Closed" },
];

const receiptNo = (r: WmCommodityReceipt) =>
  r.receiptNumber ?? r.receiptCode ?? r.receiptId ?? r.id;

const columns: Column<WmCommodityReceipt>[] = [
  {
    key: "receipt",
    header: "Receipt",
    cell: (r) => (
      <span className="font-medium text-gray-900 tabular-nums">
        {receiptNo(r)}
      </span>
    ),
  },
  {
    key: "client",
    header: "Client",
    cell: (r) => r.clientName ?? r.name ?? "—",
  },
  {
    key: "commodity",
    header: "Commodity",
    cell: (r) => r.commodity ?? r.commodityName ?? "—",
  },
  {
    key: "quantity",
    header: "Quantity",
    align: "right",
    cell: (r) => (
      <span className="font-medium text-gray-900">
        {formatQtyUnit(r.quantity, r.unit)}
      </span>
    ),
  },
  {
    key: "grade",
    header: "Grade",
    hideOnMobile: true,
    cell: (r) => (r.grade == null || r.grade === "" ? "—" : r.grade),
  },
  {
    key: "date",
    header: "Issued",
    hideOnMobile: true,
    cell: (r) => formatDate(r.dateIssued ?? r.createdAt),
  },
  {
    key: "status",
    header: "Status",
    cell: (r) => <StatusBadge status={r.status ?? r.group} />,
  },
];

export const WarehouseManagerCommodityDashboard = () => {
  const { openDrawer, closeDrawer } = useDrawerContext();
  const [status, setStatus] = useState("");
  const [commodityId, setCommodityId] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);
  // `?receipt=<id>` opens a receipt: notifications and shared links land here.
  const [selectedReceiptId, setSelectedReceiptId, closeReceipt] =
    useUrlParam("receipt");

  const { data: commodities } = useWmCommodities();
  const statsQuery = useWmCommodityStats();
  const receiptsQuery = useWmCommodityReceipts({
    search: debouncedSearch || undefined,
    status: status || undefined,
    commodityId: commodityId || undefined,
    page,
    limit: PAGE_SIZE,
  });

  const commodityOptions = useMemo(
    () => [
      { value: "", label: "All" },
      ...(commodities ?? []).map((c) => ({
        value: c.id,
        label: String(c.name ?? c.commodity ?? c.id),
      })),
    ],
    [commodities]
  );

  const meta = receiptsQuery.data?.meta;
  const hasFilters = status !== "" || commodityId !== "" || search !== "";

  const resetTo = (fn: () => void) => {
    fn();
    setPage(1);
  };

  const openNewDeposit = () =>
    openDrawer({
      withCloseButton: true,
      title: "Record a deposit",
      component: <DepositCommodityForm onClose={closeDrawer} />,
      size: "xl",
    });
  // `?action=deposit` (the command palette) opens the form.
  useUrlAction("deposit", openNewDeposit);

  return (
    <Page>
      <PageHeader
        eyebrow="Warehouse desk"
        title="Commodity management"
        description="Register deposits and keep track of every receipt issued at your warehouse."
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={openNewDeposit}
            leftSection={<Add size={16} color="#fff" />}
          >
            New deposit
          </Button>
        }
      />

      <CommodityOverviewCards
        stats={statsQuery.data}
        loading={statsQuery.isLoading}
      />

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-base font-semibold tracking-tight text-gray-900">
            Receipts
          </h2>
          {typeof meta?.total === "number" && (
            <span className="text-sm text-gray-500 tabular-nums">
              {meta.total.toLocaleString()}
            </span>
          )}
        </div>

        <Toolbar
          actions={
            <>
              <FilterMenu
                label="Status"
                options={STATUS_OPTIONS}
                value={status}
                onChange={(v) => resetTo(() => setStatus(v))}
              />
              <FilterMenu
                label="Commodity"
                options={commodityOptions}
                value={commodityId}
                onChange={(v) => resetTo(() => setCommodityId(v))}
              />
              {hasFilters && (
                <ClearFilters
                  onClick={() =>
                    resetTo(() => {
                      setStatus("");
                      setCommodityId("");
                      setSearch("");
                    })
                  }
                />
              )}
            </>
          }
        >
          <SearchField
            value={search}
            onChange={(v) => resetTo(() => setSearch(v))}
            placeholder="Search receipt or client"
          />
        </Toolbar>

        <DataTable
          columns={columns}
          rows={receiptsQuery.data?.items}
          getRowId={(r) => r.id}
          loading={receiptsQuery.isLoading}
          error={receiptsQuery.isError}
          onRetry={() => receiptsQuery.refetch()}
          onRowClick={(r) => setSelectedReceiptId(r.id)}
          empty={
            hasFilters
              ? {
                  title: "No receipts match these filters",
                  description: "Try a different status, commodity or search.",
                }
              : {
                  title: "No receipts yet",
                  description:
                    "Receipts appear here as soon as you register a deposit.",
                }
          }
          pagination={{
            page,
            totalPages: meta?.totalPages ?? 1,
            total: meta?.total,
            onChange: setPage,
          }}
        />
      </section>

      <ReceiptDetailDrawer
        receiptId={selectedReceiptId ?? null}
        onClose={closeReceipt}
      />
    </Page>
  );
};
