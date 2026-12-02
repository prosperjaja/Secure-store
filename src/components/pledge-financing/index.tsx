"use client";

import { useEffect, useState } from "react";
import { Add } from "iconsax-reactjs";

import { Pledge, PledgeStatus } from "@/src/api/types/collateral";
import {
  useMyPledge,
  useMyPledges,
} from "@/src/hooks/collateral/use-my-pledges";
import { useUrlParam } from "@/src/hooks/use-url-param";
import { useDrawerContext } from "../providers/drawer-provider";
import { PillTabs } from "../shared/collateral-ui";
import { Button } from "../ui/mantine/button";
import { Column, DataTable } from "../ui/data-table";
import { FilterMenu } from "../ui/filters";
import { Page, PageHeader, Toolbar } from "../ui/page";
import { StatusBadge } from "../ui/status-badge";
import { formatDate, formatQtyUnit } from "../../lib/format";
import { NewPledgeForm } from "./new-pledge-form";
import { PledgeDetailDrawer } from "./pledge-detail-modal";
import { ReleaseRequests } from "./release-requests";
import { PLEDGE_STATUS_LABEL, formatNaira } from "./shared";
import { useUrlAction } from "@/src/hooks/use-url-action";
import { Term } from "../shared/term";

type View = "pledges" | "releases";

const STATUS_OPTIONS: { value: PledgeStatus | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "PENDING", label: "Awaiting financier" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
  { value: "EXPIRED", label: "Expired" },
  { value: "CANCELLED", label: "Cancelled" },
];

/**
 * Client "Financing" hub. Pledge receipts to financiers serving your
 * warehouses, track every pledge, and follow the release requests you've
 * sent. The loan itself is agreed off-platform; this manages the collateral
 * side.
 */
export const PledgeFinancing = () => {
  const { openDrawer, closeDrawer } = useDrawerContext();
  const [status, setStatus] = useState<PledgeStatus | "">("");
  const [page, setPage] = useState(1);

  // The view and the open pledge live in the URL, so notifications and
  // shared links land on them (`?tab=releases`, `?pledge=<id>`).
  const [tabParam, setTabParam] = useUrlParam("tab");
  const view: View = tabParam === "releases" ? "releases" : "pledges";
  const setView = (next: View) =>
    setTabParam(next === "releases" ? next : null, { replace: true });
  const [pledgeParam, setPledgeParam, closePledge] = useUrlParam("pledge");
  /** The row clicked, so it stays open whatever the list shows next. */
  const [clicked, setClicked] = useState<Pledge | null>(null);

  const pledgesQuery = useMyPledges(
    status || page > 1 ? { status: status || undefined, page } : undefined
  );

  const listed = pledgeParam
    ? pledgesQuery.data?.items.find((p) => p.id === pledgeParam)
    : undefined;
  // A link to a pledge that isn't on the page showing is fetched by id.
  const linkedPledge = useMyPledge(
    pledgeParam && clicked?.id !== pledgeParam && !listed ? pledgeParam : null,
  );
  const detailFor = pledgeParam
    ? clicked?.id === pledgeParam
      ? clicked
      : (listed ?? linkedPledge.data ?? null)
    : null;
  const openDetail = (pledge: Pledge) => {
    setClicked(pledge);
    setPledgeParam(pledge.id);
  };

  // A link to a pledge that can't be loaded (gone, or not theirs) just
  // leaves the list showing.
  useEffect(() => {
    if (pledgeParam && linkedPledge.isError) {
      setPledgeParam(null, { replace: true });
    }
  }, [pledgeParam, linkedPledge.isError, setPledgeParam]);

  const openNewPledge = () =>
    openDrawer({
      title: "New pledge",
      component: <NewPledgeForm onClose={closeDrawer} />,
      size: "md",
    });
  useUrlAction("new-pledge", openNewPledge);

  const columns: Column<Pledge>[] = [
    {
      key: "financier",
      header: "Financier",
      cell: (p) => (
        <span className="font-medium text-gray-900">{p.financier.name}</span>
      ),
    },
    {
      key: "receipt",
      header: "Receipt",
      cell: (p) => (
        <div className="flex flex-col">
          <span className="text-gray-900 tabular-nums">
            {p.receipt.receiptNumber}
          </span>
          <span className="text-xs text-gray-500">
            {p.receipt.commodity}
            {p.receipt.grade ? ` · ${p.receipt.grade}` : ""}
          </span>
        </div>
      ),
    },
    {
      key: "quantity",
      header: "Quantity",
      align: "right",
      cell: (p) => (
        <span className="font-medium text-gray-900">
          {formatQtyUnit(p.quantity, p.receipt.unit)}
        </span>
      ),
    },
    {
      key: "valuation",
      header: "Valuation",
      align: "right",
      hideOnMobile: true,
      cell: (p) => formatNaira(p.valuationAtPledge),
    },
    {
      key: "submitted",
      header: "Submitted",
      hideOnMobile: true,
      cell: (p) => formatDate(p.createdAt),
    },
    {
      key: "expires",
      header: "Expires",
      hideOnMobile: true,
      cell: (p) => (p.status === "PENDING" ? formatDate(p.expiresAt) : "—"),
    },
    {
      key: "status",
      header: "Status",
      cell: (p) => (
        <StatusBadge status={p.status} label={PLEDGE_STATUS_LABEL[p.status]} />
      ),
    },
  ];

  return (
    <Page>
      <PageHeader
        eyebrow="Collateral financing"
        title="Financing"
        description={
          <>
            <Term name="pledge">Pledge</Term> warehouse{" "}
            <Term name="receipt">receipts</Term> to a financier as loan
            collateral, and track each pledge and{" "}
            <Term name="release">release request</Term>.
          </>
        }
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={openNewPledge}
            leftSection={<Add size={16} color="#fff" />}
          >
            New pledge
          </Button>
        }
      />

      <PillTabs<View>
        layoutId="financing-view"
        active={view}
        onChange={setView}
        tabs={[
          { key: "pledges", label: "Pledges" },
          { key: "releases", label: "Release requests" },
        ]}
      />

      {view === "pledges" ? (
        <section className="flex flex-col gap-3">
          <Toolbar
            actions={
              <FilterMenu
                label="Status"
                options={STATUS_OPTIONS}
                value={status}
                onChange={(v) => {
                  setStatus(v as PledgeStatus | "");
                  setPage(1);
                }}
              />
            }
          >
            <p className="text-sm text-gray-500">
              If a financier accepts, a lien holds the pledged volume until they
              release it.
            </p>
          </Toolbar>

          <DataTable
            columns={columns}
            rows={pledgesQuery.data?.items}
            getRowId={(p) => p.id}
            loading={pledgesQuery.isLoading}
            error={pledgesQuery.isError}
            onRetry={() => pledgesQuery.refetch()}
            onRowClick={openDetail}
            minWidth={600}
            empty={
              status
                ? {
                    title: "No pledges with this status",
                    description: "Try another status.",
                  }
                : {
                    title: "No pledges yet",
                    description:
                      "Pledge a receipt to a financier to unlock financing against your stored commodities.",
                    action: (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={openNewPledge}
                        leftSection={<Add size={14} color="#fff" />}
                      >
                        New pledge
                      </Button>
                    ),
                  }
            }
            pagination={{
              page,
              totalPages: pledgesQuery.data?.totalPages ?? 1,
              total: pledgesQuery.data?.total,
              onChange: setPage,
            }}
          />
        </section>
      ) : (
        <section className="flex flex-col gap-3">
          <ReleaseRequests />
        </section>
      )}

      <PledgeDetailDrawer
        pledge={detailFor}
        onClose={() => {
          closePledge();
          setClicked(null);
        }}
      />
    </Page>
  );
};
