"use client";

import { useMemo, useState } from "react";
import { TransactionOverviewCards } from "./overview-cards";
import { TransactionTable } from "./transaction-table";
import { WmTransactionDetailDrawer } from "./wm-transaction-detail-modal";
import { useDebouncedValue } from "@mantine/hooks";

import { Page, PageHeader, Toolbar } from "@/src/components/ui/page";
import { SearchField } from "@/src/components/ui/filters";
import { PillTabs } from "@/src/components/shared/collateral-ui";
import { formatDate, formatQtyUnit } from "@/src/lib/format";

import { useWmTransactions } from "@/src/hooks/wm/use-wm-transactions";
import { useWmTransactionsStats } from "@/src/hooks/wm/use-wm-transactions-stats";
import { WmTransactionReport, WmTransactionType } from "@/src/api/types/wm";

type TabValue = "all" | "withdrawal" | "pledge" | "deposit";

const TABS: { value: TabValue; label: string }[] = [
  { value: "all", label: "All" },
  { value: "withdrawal", label: "Withdrawal" },
  { value: "pledge", label: "Pledge" },
  { value: "deposit", label: "Deposit" },
];

const TAB_TYPE: Record<TabValue, WmTransactionType | undefined> = {
  all: undefined,
  withdrawal: "WITHDRAWAL",
  pledge: "PLEDGE",
  deposit: "DEPOSIT",
};

const fmtDate = formatDate;

const toRow = (t: WmTransactionReport) => ({
  id: t.id,
  transactionId: t.transactionId ?? t.reference ?? t.id,
  status: t.status ?? "",
  clientName: t.clientName ?? t.name ?? "—",
  date: fmtDate(t.date ?? t.createdAt),
  type: (t.type ?? "").toString(),
  commodity: t.commodity ?? "—",
  quantity: formatQtyUnit(t.quantity, t.unit),
  receiptId: t.receiptNumber ?? t.receiptId ?? "—",
});

export const WarehouseManagerTransactionDashboard = () => {
  const [activeTab, setActiveTab] = useState<TabValue>("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<{
    type: string;
    id: string;
  } | null>(null);

  const statsQuery = useWmTransactionsStats();
  const { data, isLoading, isError, refetch } = useWmTransactions({
    type: TAB_TYPE[activeTab],
    search: debouncedSearch || undefined,
    page,
    limit: 10,
  });

  const items = useMemo(() => data?.items ?? [], [data]);
  const rows = useMemo(() => items.map(toRow), [items]);

  const onView = (id: string) => {
    const raw = items.find((t) => t.id === id);
    setSelected({ type: (raw?.type ?? "").toString(), id });
  };

  return (
    <Page>
      <PageHeader
        eyebrow="Warehouse desk"
        title="Transaction report"
        description="Every deposit, withdrawal and pledge recorded at your warehouses."
      />

      <TransactionOverviewCards
        stats={statsQuery.data}
        loading={statsQuery.isLoading}
      />

      <section className="flex flex-col gap-3">
        <Toolbar
          actions={
            <SearchField
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search transaction, client or commodity"
            />
          }
        >
          <PillTabs
            tabs={TABS.map((t) => ({ key: t.value, label: t.label }))}
            active={activeTab}
            onChange={(k) => {
              setActiveTab(k);
              setPage(1);
            }}
            layoutId="wm-txn-tabs"
          />
        </Toolbar>

        <TransactionTable
          transactions={rows}
          loading={isLoading}
          error={isError}
          onRetry={() => refetch()}
          filtered={search !== "" || activeTab !== "all"}
          meta={data?.meta}
          page={page}
          onPageChange={setPage}
          onView={onView}
        />
      </section>

      <WmTransactionDetailDrawer
        type={selected?.type ?? null}
        id={selected?.id ?? null}
        onClose={() => setSelected(null)}
      />
    </Page>
  );
};
