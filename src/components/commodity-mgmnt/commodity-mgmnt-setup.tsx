"use client";

import { useEffect, useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";

import { CommoditySidebar } from "./commodity-sidebar";
import { CommodityCards } from "./commodity-cards";
import { CommodityMgmntTable } from "./commodity-mgmnt-table";
import { CommoditySummaryStats } from "./commodity-summary-stats";
import { Segmented } from "../client-dashboard/chart-filter";
import { Page, PageHeader, Toolbar } from "../ui/page";
import { SearchField } from "../ui/filters";
import { useMyCommodities } from "../../hooks/commodities/use-my-commodities";
import { useCommodityReceipts } from "../../hooks/commodities/use-commodity-receipts";
import { ClientCommodity } from "../../api/types/commodities";
import { EmptyState } from "../shared/empty-state";
import { Pagination } from "../ui/data-table";
import { LIST_PAGE_SIZE } from "../../api/types/common";

const VIEW_OPTIONS = [
  { value: "cards" as const, label: "Cards" },
  { value: "table" as const, label: "Table" },
];

export const CommodityMgmntSetup = () => {
  const { data: commodities, isLoading: commoditiesLoading } =
    useMyCommodities();

  const [view, setView] = useState<"cards" | "table">("cards");
  const [selectedCommodity, setSelectedCommodity] =
    useState<ClientCommodity | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);

  // Auto-select the first commodity the first time the list lands.
  useEffect(() => {
    if (!selectedCommodity && commodities && commodities.length > 0) {
      setSelectedCommodity(commodities[0]);
    }
  }, [commodities, selectedCommodity]);

  const {
    data: receipts,
    isLoading: receiptsLoading,
    isError: receiptsError,
  } = useCommodityReceipts(selectedCommodity?.id ?? null, {
    search: debouncedSearch || undefined,
    page,
    limit: LIST_PAGE_SIZE,
  });
  const pagination = receipts?.pagination;

  const receiptItems = useMemo(() => receipts?.items ?? [], [receipts]);
  const fallbackUnit = selectedCommodity?.unit;

  return (
    <Page>
      <PageHeader
        eyebrow="Your holdings"
        title="Commodities"
        description="What you have stored per commodity, and every receipt behind it."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <CommoditySidebar
          selectedCommodityId={selectedCommodity?.id ?? null}
          onSelectCommodity={(commodity) => {
            setSelectedCommodity(commodity);
            setSearch("");
            setPage(1);
          }}
        />

        <div className="flex min-w-0 flex-col gap-6">
          {!selectedCommodity && !commoditiesLoading ? (
            <div className="rounded-xl border border-gray-200 bg-white shadow-xs">
              <EmptyState
                title="No commodity selected"
                description="Pick a commodity to see its volumes and receipts."
              />
            </div>
          ) : (
            <>
              <CommoditySummaryStats
                commodityId={selectedCommodity?.id ?? null}
                fallbackUnit={fallbackUnit}
              />

              <section className="flex flex-col gap-3">
                <h2 className="text-base font-semibold tracking-tight text-gray-900">
                  {selectedCommodity?.name
                    ? `${selectedCommodity.name} receipts`
                    : "Receipts"}
                </h2>
                <Toolbar
                  actions={
                    <Segmented
                      label="Layout"
                      options={VIEW_OPTIONS}
                      value={view}
                      onChange={setView}
                    />
                  }
                >
                  <SearchField
                    value={search}
                    onChange={(value) => {
                      setSearch(value);
                      setPage(1);
                    }}
                    placeholder="Search receipts"
                  />
                </Toolbar>

                {view === "cards" ? (
                  <CommodityCards
                    receipts={receiptItems}
                    isLoading={receiptsLoading}
                    isError={receiptsError}
                    search={search}
                    fallbackUnit={fallbackUnit}
                    fallbackCommodityName={selectedCommodity?.name}
                  />
                ) : (
                  <CommodityMgmntTable
                    receipts={receiptItems}
                    isLoading={receiptsLoading}
                    isError={receiptsError}
                    search={search}
                    fallbackUnit={fallbackUnit}
                    fallbackCommodityName={selectedCommodity?.name}
                  />
                )}
                {pagination && pagination.totalPages > 1 && (
                  <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-xs">
                    <Pagination
                      page={page}
                      totalPages={pagination.totalPages}
                      total={pagination.total}
                      onChange={setPage}
                    />
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </Page>
  );
};
