"use client";

import { useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";

import { StatsCards } from "./stats-cards";
import { SearchTabs, ReceiptTab } from "./search-tabs";
import { ReceiptMgmntTable } from "./receipt-mgmnt-table";
import { ReceiptDetailDrawer } from "./receipt-detail-modal";
import { Page, PageHeader, Toolbar } from "../ui/page";
import { SearchField } from "../ui/filters";
import { useUrlParam } from "../../hooks/use-url-param";

const PAGE_SIZE = 10;

export const ReceiptManagement = () => {
  const [tab, setTab] = useState<ReceiptTab>("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);
  // `?receipt=<id>` opens a receipt: notifications and shared links land here.
  const [selectedReceiptId, setSelectedReceiptId, closeReceipt] =
    useUrlParam("receipt");

  const handleTabChange = (next: ReceiptTab) => {
    setTab(next);
    setPage(1);
  };

  const handleSearchChange = (next: string) => {
    setSearch(next);
    setPage(1);
  };

  return (
    <Page>
      <PageHeader
        eyebrow="Your holdings"
        title="Receipt management"
        description="Every warehouse receipt issued to your account, with what's available, on hold or closed."
      />

      <StatsCards />

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold tracking-tight text-gray-900">
          Receipts
        </h2>
        <Toolbar actions={<SearchTabs value={tab} onChange={handleTabChange} />}>
          <SearchField
            value={search}
            onChange={handleSearchChange}
            placeholder="Search receipt number"
          />
        </Toolbar>
        <ReceiptMgmntTable
          tab={tab}
          search={debouncedSearch}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          onView={(id) => setSelectedReceiptId(id)}
        />
      </section>

      <ReceiptDetailDrawer
        receiptId={selectedReceiptId ?? null}
        onClose={closeReceipt}
      />
    </Page>
  );
};
