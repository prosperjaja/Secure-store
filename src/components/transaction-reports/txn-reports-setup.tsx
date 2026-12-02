"use client";

import { useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { DocumentDownload } from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { Page, PageHeader, Toolbar } from "../ui/page";
import { SearchField } from "../ui/filters";
import { gray } from "../ui/tokens";
import { TAB_TO_BACKEND, TxnReportTable } from "./txn-report-table";
import { TransactionSummaryCards } from "./transaction-summary-cards";
import { TransactionTabs, TransactionType } from "./transaction-tabs";
import { TransactionDetailDrawer } from "./transaction-detail-modal";
import { useUrlParam } from "../../hooks/use-url-param";
import { meRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";

const PAGE_SIZE = 10;

export const TxnReportsSetup = () => {
  const [activeTab, setActiveTab] = useState<TransactionType>("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);
  // GET /me/transactions/:type/:id needs both pieces. `?open=TYPE:id`
  // names the open one, so notifications and shared links land on it.
  const [openParam, setOpenParam, closeOpen] = useUrlParam("open");
  const selected = (() => {
    const at = openParam?.indexOf(":") ?? -1;
    return openParam && at > 0
      ? { type: openParam.slice(0, at), id: openParam.slice(at + 1) }
      : null;
  })();
  const [exporting, setExporting] = useState(false);

  const handleTabChange = (next: TransactionType) => {
    setActiveTab(next);
    setPage(1);
  };

  const handleSearchChange = (next: string) => {
    setSearch(next);
    setPage(1);
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      // The client's own export, with the table's filters (batch 2C).
      const res = await meRoutes.exportTransactions({
        type: TAB_TO_BACKEND[activeTab],
        search: debouncedSearch.trim() || undefined,
      });
      const blob = new Blob([res.data], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `transactions-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;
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
        eyebrow="Reporting"
        title="Transaction reports"
        description="Every deposit, withdrawal, pledge, release and trade on your receipts."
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

      <TransactionSummaryCards />

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold tracking-tight text-gray-900">
          Transactions
        </h2>
        <Toolbar
          actions={
            <TransactionTabs
              activeTab={activeTab}
              onTabChange={handleTabChange}
            />
          }
        >
          <SearchField
            value={search}
            onChange={handleSearchChange}
            placeholder="Search reference, receipt or commodity"
          />
        </Toolbar>

        <TxnReportTable
          filterType={activeTab}
          search={debouncedSearch}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          onView={(type, id) => setOpenParam(`${String(type)}:${id}`)}
        />
      </section>

      <TransactionDetailDrawer
        type={selected?.type ?? null}
        transactionId={selected?.id ?? null}
        onClose={closeOpen}
      />
    </Page>
  );
};
