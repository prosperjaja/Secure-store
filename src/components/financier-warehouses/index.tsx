"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@mantine/core";
import { Add, Warning2 } from "iconsax-reactjs";

import {
  WarehouseLink,
  WarehouseLinkStatus,
} from "@/src/api/types/collateral";
import {
  useFinancierWarehouses,
  useOffboardWarehouse,
} from "@/src/hooks/financier/use-financier-warehouses";
import { formatDate } from "@/src/lib/format";
import { LIST_PAGE_SIZE } from "@/src/api/types/common";
import { useDrawerContext } from "../providers/drawer-provider";
import { PillTabs } from "../shared/collateral-ui";
import { formatNaira } from "../financier-dashboard/money";
import { Column, DataTable } from "../ui/data-table";
import { Button } from "../ui/mantine/button";
import { Page, PageHeader } from "../ui/page";
import { StatusBadge } from "../ui/status-badge";
import { semantic } from "../ui/tokens";
import { OnboardWarehouseForm } from "./onboard-warehouse-form";
import { PausedWhileSuspended } from "../providers/org-suspended-gate";
import { useOrgSuspended } from "@/src/contexts/org-suspended-context";
import { useUrlAction } from "@/src/hooks/use-url-action";

/** The BE has no REJECTED literal — a TA rejection arrives as OFFBOARDED with
 *  a decisionReason and no signedAt. */
const isRejected = (link: WarehouseLink) =>
  link.status === "OFFBOARDED" &&
  Boolean(link.decisionReason) &&
  !link.signedAt;

const LinkStatus = ({ link }: { link: WarehouseLink }) =>
  isRejected(link) ? (
    <StatusBadge status="REJECTED" />
  ) : link.status === "PENDING" ? (
    <StatusBadge status="PENDING" label="Awaiting approval" />
  ) : (
    <StatusBadge status={link.status} />
  );

const STATUS_TABS: { key: WarehouseLinkStatus | "ALL"; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "ACTIVE", label: "Active" },
  { key: "PENDING", label: "Awaiting approval" },
  { key: "OFFBOARDED", label: "Offboarded or rejected" },
];

export const FinancierWarehouses = () => {
  const { openDrawer, closeDrawer } = useDrawerContext();
  const router = useRouter();
  const [status, setStatus] = useState<WarehouseLinkStatus | "ALL">("ALL");

  const [page, setPage] = useState(1);
  const linksQuery = useFinancierWarehouses({
    ...(status === "ALL" ? {} : { status }),
    page,
    limit: LIST_PAGE_SIZE,
  });
  const offboard = useOffboardWarehouse();
  const [offboarding, setOffboarding] = useState<WarehouseLink | null>(null);
  // A suspended bank can't onboard or offboard warehouses (batch 2C, D-3).
  const { suspended } = useOrgSuspended();

  const openOnboard = () =>
    openDrawer({
      title: "Request a warehouse link",
      component: <OnboardWarehouseForm onClose={closeDrawer} />,
      size: "md",
    });
  // Not while suspended: the form would only be refused.
  useUrlAction("onboard", () => {
    if (!suspended) openOnboard();
  });

  /** Outstanding collateral blocks offboarding — the BE refuses it too. */
  const blockedByLiens = (link: WarehouseLink | null) =>
    Number(link?.lienedValue ?? 0) > 0;

  const confirmOffboard = () => {
    if (!offboarding || blockedByLiens(offboarding)) return;
    offboard.mutate(offboarding.id, {
      onSettled: () => setOffboarding(null),
    });
  };

  const columns: Column<WarehouseLink>[] = [
    {
      key: "warehouse",
      header: "Warehouse",
      className: "whitespace-nowrap",
      cell: (link) => (
        <div className="flex min-w-0 flex-col">
          <span className="font-medium text-gray-900">
            {link.warehouse.name}
          </span>
          {/* Banks work with every organisation's warehouses, and names
              can repeat across them. */}
          {link.warehouse.location || link.warehouse.tenantName ? (
            <span className="text-xs text-gray-500">
              {[link.warehouse.location, link.warehouse.tenantName]
                .filter(Boolean)
                .join(" · ")}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: "clients",
      header: "Clients",
      align: "right",
      hideOnMobile: true,
      cell: (link) => link.clientCount?.toLocaleString() ?? "—",
    },
    {
      key: "stock",
      header: "Total stock value",
      className: "whitespace-nowrap",
      align: "right",
      hideOnMobile: true,
      cell: (link) => formatNaira(link.totalStockValue),
    },
    {
      key: "liened",
      header: "Liened to you",
      className: "whitespace-nowrap",
      align: "right",
      cell: (link) => (
        <span className="font-medium text-gray-900">
          {formatNaira(link.lienedValue)}
        </span>
      ),
    },
    {
      key: "signed",
      header: "Signed",
      className: "whitespace-nowrap",
      hideOnMobile: true,
      cell: (link) => (
        <span className="text-gray-500">{formatDate(link.signedAt)}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (link) => <LinkStatus link={link} />,
    },
    {
      key: "actions",
      header: (
        // `relative` keeps the absolutely-positioned sr-only label inside
        // the table's scroll box so it can't widen the page.
        <span className="relative">
          <span className="sr-only">Actions</span>
        </span>
      ),
      align: "right",
      // `relative` contains the sr-only header so it can't widen the page.
      className: "relative",
      cell: (link) =>
        // Always offered on an active link — the modal explains why it's
        // blocked when liens are outstanding, so the capability stays
        // discoverable instead of silently disappearing.
        link.status === "ACTIVE" ? (
          <PausedWhileSuspended paused={suspended}>
            <Button
              variant="subtle"
              size="sm"
              className="!text-danger-700 hover:!bg-danger-50"
              disabled={offboard.isPending || suspended}
              onClick={() => setOffboarding(link)}
            >
              Offboard
            </Button>
          </PausedWhileSuspended>
        ) : isRejected(link) ? (
          <span
            className="inline-block max-w-[200px] truncate text-xs text-gray-500"
            title={link.decisionReason ?? undefined}
          >
            {link.decisionReason}
          </span>
        ) : (
          <span className="text-gray-400">—</span>
        ),
    },
  ];

  const blocked = blockedByLiens(offboarding);

  return (
    <Page>
      <PageHeader
        eyebrow="Financier"
        title="Warehouses"
        description="Warehouses you've onboarded. Clients storing there can pledge their receipts to you for financing."
        actions={
          <PausedWhileSuspended paused={suspended}>
            <Button
              variant="primary"
              size="md"
              onClick={openOnboard}
              disabled={suspended}
              leftSection={<Add size={16} color="currentColor" />}
            >
              Onboard warehouse
            </Button>
          </PausedWhileSuspended>
        }
      />

      <section className="flex flex-col gap-3">
        <PillTabs
          layoutId="financier-warehouse-status"
          tabs={STATUS_TABS}
          active={status}
          onChange={(next) => {
            setStatus(next);
            setPage(1);
          }}
        />

        <DataTable
          columns={columns}
          rows={linksQuery.data?.items}
          getRowId={(l) => l.id}
          loading={linksQuery.isLoading}
          error={linksQuery.isError}
          onRetry={() => linksQuery.refetch()}
          minWidth={560}
          pagination={{
            page,
            totalPages: linksQuery.data?.totalPages ?? 1,
            total: linksQuery.data?.total,
            onChange: setPage,
          }}
          empty={{
            title: "No warehouses in this view",
            description:
              "Onboard a warehouse to start receiving pledges from its clients.",
            action: suspended ? undefined : (
              <Button
                variant="primary"
                size="sm"
                onClick={openOnboard}
                leftSection={<Add size={14} color="#fff" />}
              >
                Onboard warehouse
              </Button>
            ),
          }}
        />
      </section>

      {/* Offboarding ends the relationship with that facility — confirm first. */}
      <Modal
        opened={Boolean(offboarding)}
        onClose={() => setOffboarding(null)}
        centered
        radius="lg"
        size="md"
        title={
          <span className="text-base font-semibold text-gray-900">
            {blocked ? "Can't offboard yet" : "Offboard warehouse"}
          </span>
        }
      >
        {blocked ? (
          /* Blocked — collateral is still sitting in this warehouse. */
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3 rounded-lg border border-warning-200 bg-warning-50 p-3.5">
              <Warning2
                size={18}
                color={semantic.warning[700]}
                className="mt-0.5 shrink-0"
              />
              <p className="text-sm text-warning-700">
                You still hold{" "}
                <span className="font-semibold tabular-nums">
                  {formatNaira(offboarding?.lienedValue)}
                </span>{" "}
                of collateral at{" "}
                <span className="font-semibold">
                  {offboarding?.warehouse.name}
                </span>
                .
              </p>
            </div>
            <p className="text-sm text-gray-500">
              A warehouse can only be offboarded once none of your liens remain
              there. Those liens clear as the clients repay and you approve
              their release requests.
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button variant="default" onClick={() => setOffboarding(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setOffboarding(null);
                  router.push("/lien-operations");
                }}
              >
                View lien portfolio
              </Button>
            </div>
          </div>
        ) : (
          /* Clear to offboard — confirm. */
          <div className="flex flex-col gap-4">
            <p className="text-sm text-gray-500">
              Stop financing at{" "}
              <span className="font-medium text-gray-900">
                {offboarding?.warehouse.name}
              </span>
              {offboarding?.warehouse.location
                ? ` (${offboarding.warehouse.location})`
                : ""}
              ?
            </p>
            <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 text-sm text-gray-600">
              <li className="px-3.5 py-2.5">
                Clients storing there will no longer be able to pledge receipts
                to you.
              </li>
              <li className="px-3.5 py-2.5">
                Pending pledges at this warehouse will be rejected, and the
                clients notified.
              </li>
              <li className="px-3.5 py-2.5">
                Liens you hold elsewhere are unaffected. You can onboard this
                warehouse again later.
              </li>
            </ul>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                variant="default"
                onClick={() => setOffboarding(null)}
                disabled={offboard.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={confirmOffboard}
                loading={offboard.isPending}
              >
                Offboard warehouse
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </Page>
  );
};
