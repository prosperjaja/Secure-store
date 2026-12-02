"use client";

import { use, useMemo, useState } from "react";
import { Skeleton } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";

import { ClientHeader } from "@/src/components/client-details/client-header";
import { ClientOverviewCards } from "@/src/components/client-details/client-overview-cards";
import { ReceiptsTable } from "@/src/components/client-details/receipts-table";
import { TransactionsTable } from "@/src/components/client-details/transactions-table";
import { ReceiptDetailDrawer } from "@/src/components/client-details/receipt-detail-modal";
import { Page, Toolbar, BackLink } from "@/src/components/ui/page";
import { StatCard, StatGrid } from "@/src/components/ui/stat-card";
import { FilterMenu, SearchField } from "@/src/components/ui/filters";
import { Button } from "@/src/components/ui/mantine/button";
import { EmptyState } from "@/src/components/shared/empty-state";
import { PillTabs } from "@/src/components/shared/collateral-ui";
import { formatDate, formatQtyUnit } from "@/src/lib/format";
import { ClientDetails } from "@/src/types/transaction";
import { Receipt } from "@/src/types/receipt";
import { useWmClient } from "@/src/hooks/wm/use-wm-client";
import { useUrlParam } from "@/src/hooks/use-url-param";
import { useAuth } from "@/src/contexts/auth-context";
import { UserRole } from "@/src/types/auth";
import { useWmClientReceipts } from "@/src/hooks/wm/use-wm-client-receipts";
import { useWmClientTransactions } from "@/src/hooks/wm/use-wm-client-transactions";
import { WmTransactionType } from "@/src/api/types/wm";
import {
  WmClientDetail,
  WmClientReceipt,
  wmClientCode,
  wmClientFullName,
  wmClientId,
} from "@/src/api/types/wm";

const fmtDate = formatDate;

const TX_TYPES: { value: WmTransactionType | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "DEPOSIT", label: "Deposit" },
  { value: "WITHDRAWAL", label: "Withdrawal" },
  { value: "LOAN", label: "Loan" },
  { value: "TRADE", label: "Trade" },
];

const toClientDetails = (c: WmClientDetail): ClientDetails => {
  const status = (c.status ?? "").toUpperCase();
  const stats = c.receiptStats ?? c.stats ?? {};
  return {
    id: wmClientId(c),
    name: wmClientFullName(c) || "Unnamed client",
    status:
      status === "ACTIVE"
        ? "active"
        : status === "PENDING"
        ? "pending"
        : "inactive",
    phoneNumber: c.phone ?? c.phoneNumber ?? "—",
    clientId: wmClientCode(c),
    occupation: c.occupation ?? (c.type as string) ?? "—",
    lastActivity: fmtDate(c.lastDepositAt ?? c.updatedAt),
    residentialAddress: c.residentialAddress ?? "—",
    activeReceipt: stats.active ?? stats.activeReceipts ?? c.activeReceipts ?? 0,
    totalReceipt:
      stats.total ?? stats.totalReceipts ?? c.totalReceipts ?? c.receiptsCount ?? 0,
    underLien: stats.liened ?? stats.underLien ?? 0,
    cancelled: stats.cancelled ?? 0,
    actionNeeded: c.actionNeeded
      ? {
          withdrawalDispatches: c.actionNeeded.withdrawalDispatches,
          total: c.actionNeeded.total,
        }
      : undefined,
  };
};

const parseGrade = (g?: string | number | null): number => {
  if (typeof g === "number") return g;
  if (typeof g === "string") {
    const m = g.match(/\d+/);
    if (m) return Number(m[0]);
  }
  return 0;
};

const toReceiptRow = (r: WmClientReceipt): Receipt => {
  const qty =
    typeof r.quantity === "number"
      ? r.quantity
      : typeof r.quantity === "string"
      ? Number(r.quantity) || 0
      : 0;
  return {
    id: r.receiptNumber ?? r.receiptCode ?? r.id,
    commodity: r.commodity ?? r.commodityName ?? "—",
    quantity: qty,
    netWeight:
      typeof r.netWeightMt === "number"
        ? `${r.netWeightMt}mt`
        : r.unit
        ? formatQtyUnit(qty, r.unit)
        : "—",
    grade: parseGrade(r.grade),
    dateIssued: fmtDate(r.dateIssued ?? r.createdAt),
    status: ((r.group ?? r.status) ?? "")
      .toString()
      .toLowerCase() as Receipt["status"],
  };
};

/** Managers go back to their clients; a tenant admin, to the manager they
 *  came from (or the dashboard, from a notification). */
const ClientBackLink = () => {
  const { user } = useAuth();
  const [managerId] = useUrlParam("managerId");
  if (user?.role !== UserRole.TENANT_ADMIN) {
    return <BackLink href="/clients" label="Clients" />;
  }
  return managerId ? (
    <BackLink
      href={`/managers/${encodeURIComponent(managerId)}`}
      label="Manager"
    />
  ) : (
    <BackLink href="/dashboard" label="Dashboard" />
  );
};

export default function ClientDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <ClientDetailsPageContent id={id} />;
}

function ClientDetailsPageContent({ id }: { id: string }) {
  const [activeTab, setActiveTab] = useState<"receipts" | "transactions">(
    "receipts"
  );
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);
  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(
    null
  );
  const [txType, setTxType] = useState<WmTransactionType | "">("");
  const [txPage, setTxPage] = useState(1);

  const { user } = useAuth();
  const { data, isLoading, isError, refetch } = useWmClient(id);

  const receiptsQuery = useWmClientReceipts(id, {
    search: debouncedSearch || undefined,
    page,
    limit: 10,
  });

  const transactionsQuery = useWmClientTransactions(
    activeTab === "transactions" ? id : null,
    { type: txType || undefined, page: txPage, limit: 10 }
  );

  const client = useMemo(
    () => (data ? toClientDetails(data) : null),
    [data]
  );

  const receiptRows = useMemo(
    () => (receiptsQuery.data?.items ?? []).map(toReceiptRow),
    [receiptsQuery.data]
  );

  const receiptRowIds = useMemo(
    () => (receiptsQuery.data?.items ?? []).map((r) => r.id),
    [receiptsQuery.data]
  );

  if (isLoading) {
    return (
      <Page>
        <div className="flex flex-col gap-2">
          <Skeleton height={14} width={80} radius="sm" />
          <Skeleton height={28} width={260} radius="sm" />
          <Skeleton height={14} width={420} radius="sm" />
        </div>
        <StatGrid columns={4}>
          {[0, 1, 2, 3].map((i) => (
            <StatCard key={i} label="" value="" loading />
          ))}
        </StatGrid>
        <Skeleton height={320} radius="lg" />
      </Page>
    );
  }

  if (isError || !client) {
    return (
      <Page>
        <ClientBackLink />
        <div className="rounded-xl border border-gray-200 bg-white">
          <EmptyState
            tone="error"
            title="Couldn't load this client"
            description="Something went wrong fetching this profile."
            action={
              <Button variant="default" onClick={() => refetch()}>
                Try again
              </Button>
            }
          />
        </div>
      </Page>
    );
  }

  const TABS: { key: "receipts" | "transactions"; label: string }[] = [
    { key: "receipts", label: "Receipts" },
    { key: "transactions", label: "Transactions" },
  ];

  return (
    <Page>
      <div className="flex flex-col gap-3">
        <ClientBackLink />
        <ClientHeader client={client} />
      </div>

      <ClientOverviewCards
        activeReceipt={client.activeReceipt}
        totalReceipt={client.totalReceipt}
        underLien={client.underLien}
        cancelled={client.cancelled}
      />

      <section className="flex flex-col gap-3">
        <Toolbar
          actions={
            activeTab === "transactions" ? (
              <FilterMenu
                label="Type"
                options={TX_TYPES}
                value={txType}
                onChange={(v) => {
                  setTxType(v as WmTransactionType | "");
                  setTxPage(1);
                }}
              />
            ) : (
              <SearchField
                value={search}
                onChange={(v) => {
                  setSearch(v);
                  setPage(1);
                }}
                placeholder="Search receipts"
              />
            )
          }
        >
          <PillTabs
            tabs={TABS}
            active={activeTab}
            onChange={setActiveTab}
            layoutId="client-detail-tabs"
          />
        </Toolbar>

        {activeTab === "receipts" && (
          <ReceiptsTable
            receipts={receiptRows}
            rowIds={receiptRowIds}
            loading={receiptsQuery.isLoading}
            error={receiptsQuery.isError}
            onRetry={() => receiptsQuery.refetch()}
            filtered={search !== ""}
            meta={receiptsQuery.data?.meta}
            page={page}
            onPageChange={setPage}
            onView={setSelectedReceiptId}
          />
        )}

        {activeTab === "transactions" && (
          <TransactionsTable
            transactions={transactionsQuery.data?.items ?? []}
            loading={transactionsQuery.isLoading}
            error={transactionsQuery.isError}
            onRetry={() => transactionsQuery.refetch()}
            filtered={txType !== ""}
            meta={transactionsQuery.data?.meta}
            page={txPage}
            onPageChange={setTxPage}
          />
        )}
      </section>

      <ReceiptDetailDrawer
        receiptId={selectedReceiptId}
        onClose={() => setSelectedReceiptId(null)}
        readOnly={user?.role !== UserRole.WAREHOUSE_MANAGER}
      />
    </Page>
  );
}

