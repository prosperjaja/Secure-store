"use client";

import { useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";

import { Lien, LienStatus } from "@/src/api/types/collateral";
import {
  useFinancierLien,
  useFinancierLiens,
} from "@/src/hooks/financier/use-financier-liens";
import { useLinkedDrawer } from "@/src/hooks/use-linked-drawer";
import { formatDate, formatQtyUnit } from "@/src/lib/format";
import { LIST_PAGE_SIZE } from "@/src/api/types/common";
import { PillTabs } from "../shared/collateral-ui";
import { Column, DataTable } from "../ui/data-table";
import { SearchField } from "../ui/filters";
import { Page, PageHeader, Toolbar } from "../ui/page";
import { StatusBadge } from "../ui/status-badge";
import { LienDetailDrawer } from "./lien-detail-drawer";
import { Term } from "../shared/term";

const STATUS_TABS: { key: LienStatus | "ALL"; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "ACTIVE", label: "Active" },
  { key: "PARTIALLY_RELEASED", label: "Partially released" },
  { key: "RELEASED", label: "Released" },
];

const formatNaira = (value?: string | null) => {
  const n = Number(value);
  if (!value || Number.isNaN(n)) return "—";
  return `₦${n.toLocaleString()}`;
};

const columns: Column<Lien>[] = [
  {
    key: "receipt",
    header: "Receipt",
    className: "whitespace-nowrap",
    cell: (l) => (
      <div className="flex flex-col">
        <span className="font-medium text-gray-900 tabular-nums">
          {l.receipt.receiptNumber}
        </span>
        <span className="text-xs text-gray-500">
          {l.receipt.commodity}
          {l.receipt.grade ? ` · ${l.receipt.grade}` : ""}
        </span>
      </div>
    ),
  },
  {
    key: "client",
    header: "Client",
    className: "whitespace-nowrap",
    cell: (l) => (
      <div className="flex flex-col">
        <span className="text-gray-900">{l.client.name}</span>
        <span className="text-xs text-gray-500">{l.warehouse.name}</span>
      </div>
    ),
  },
  {
    key: "original",
    header: "Original qty",
    className: "whitespace-nowrap",
    align: "right",
    hideOnMobile: true,
    cell: (l) => formatQtyUnit(l.quantity, l.receipt.unit),
  },
  {
    key: "remaining",
    header: "Remaining",
    className: "whitespace-nowrap",
    align: "right",
    cell: (l) => (
      <span className="font-medium text-gray-900">
        {formatQtyUnit(l.remainingQuantity, l.receipt.unit)}
      </span>
    ),
  },
  {
    key: "valuation",
    header: "Current value",
    className: "whitespace-nowrap",
    align: "right",
    cell: (l) => (
      <span className="font-medium text-gray-900">
        {formatNaira(l.currentValuation)}
      </span>
    ),
  },
  {
    key: "placed",
    header: "Placed",
    className: "whitespace-nowrap",
    hideOnMobile: true,
    cell: (l) => <span className="text-gray-500">{formatDate(l.placedAt)}</span>,
  },
  {
    key: "status",
    header: "Status",
    cell: (l) => <StatusBadge status={l.status} />,
  },
];

/**
 * The financier's live book of liens. Liens are created automatically when a
 * pledge is accepted and lifted through approved release requests — there is
 * no manual "place lien" operation.
 */
export const LienPortfolio = () => {
  const [status, setStatus] = useState<LienStatus | "ALL">("ACTIVE");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search.trim(), 300);
  const [page, setPage] = useState(1);

  // `?lien=<id>` opens a lien: notifications and shared links land here.
  const { open: openDetail } = useLinkedDrawer<Lien>(
    "lien",
    useFinancierLien,
    (lien, close) => ({
      title: "Lien details",
      component: <LienDetailDrawer lien={lien} onClose={close} />,
      size: "md",
    }),
  );

  // A page at a time (R-03), searched on the server (R-17).
  const liensQuery = useFinancierLiens({
    ...(status === "ALL" ? {} : { status }),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    page,
    limit: LIST_PAGE_SIZE,
  });
  const liens = liensQuery.data?.items ?? [];

  const changeSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <Page>
      <PageHeader
        eyebrow="Financier"
        title="Lien portfolio"
        description={
          <>
            Every commodity pledged to you as collateral: what you hold, for
            whom, and what it&apos;s worth today. A{" "}
            <Term name="lien">lien</Term> appears when you accept a pledge and
            clears when you approve the client&apos;s{" "}
            <Term name="release">release request</Term>.
          </>
        }
      />

      <section className="flex flex-col gap-3">
        <Toolbar
          actions={
            <PillTabs
              layoutId="lien-portfolio-status"
              tabs={STATUS_TABS}
              active={status}
              onChange={(next) => {
                setStatus(next);
                setPage(1);
              }}
            />
          }
        >
          <SearchField
            value={search}
            onChange={changeSearch}
            placeholder="Search client, receipt or warehouse"
            className="sm:w-96"
          />
        </Toolbar>

        <DataTable
          columns={columns}
          rows={liens}
          getRowId={(l) => l.id}
          loading={liensQuery.isLoading}
          error={liensQuery.isError}
          onRetry={() => liensQuery.refetch()}
          onRowClick={openDetail}
          minWidth={720}
          pagination={{
            page,
            totalPages: liensQuery.data?.totalPages ?? 1,
            total: liensQuery.data?.total,
            onChange: setPage,
          }}
          empty={
            search.trim()
              ? {
                  title: "No liens match your search",
                  description: "Try a different client, receipt or warehouse.",
                }
              : {
                  title: "No liens in this view",
                  description:
                    "When you accept a client's pledge, the collateral it secures is listed here.",
                }
          }
        />
      </section>
    </Page>
  );
};
