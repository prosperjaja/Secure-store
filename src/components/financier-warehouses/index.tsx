"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@mantine/core";
import { Add, Buildings2, Warning2 } from "iconsax-reactjs";

import {
  WarehouseLink,
  WarehouseLinkStatus,
} from "@/src/api/types/collateral";
import {
  useFinancierWarehouses,
  useOffboardWarehouse,
} from "@/src/hooks/financier/use-financier-warehouses";
import { useDrawerContext } from "../providers/drawer-provider";
import {
  ActionButton,
  ListState,
  PILL,
  PageHeader,
  PillStyle,
  PillTabs,
  StatusPill,
  TableShell,
  cellClass,
  cellMuted,
  rowClass,
} from "../shared/collateral-ui";
import { OnboardWarehouseForm } from "./onboard-warehouse-form";

/** The BE has no REJECTED literal — a TA rejection arrives as OFFBOARDED with
 *  a decisionReason and no signedAt. */
const isRejected = (link: WarehouseLink) =>
  link.status === "OFFBOARDED" &&
  Boolean(link.decisionReason) &&
  !link.signedAt;

const pillFor = (link: WarehouseLink): PillStyle => {
  if (isRejected(link)) return PILL.red("Rejected");
  if (link.status === "PENDING") return PILL.amber("Awaiting Approval");
  if (link.status === "ACTIVE") return PILL.green("Active");
  return PILL.gray("Offboarded");
};

const formatNaira = (value?: string | null) => {
  const n = Number(value);
  if (!value || Number.isNaN(n)) return "—";
  if (n >= 1_000_000_000) return `₦${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`;
  return `₦${n.toLocaleString()}`;
};

const STATUS_TABS: { key: WarehouseLinkStatus | "ALL"; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "ACTIVE", label: "Active" },
  { key: "PENDING", label: "Awaiting Approval" },
  { key: "OFFBOARDED", label: "Offboarded / Rejected" },
];

export const FinancierWarehouses = () => {
  const { openDrawer, closeDrawer } = useDrawerContext();
  const router = useRouter();
  const [status, setStatus] = useState<WarehouseLinkStatus | "ALL">("ALL");

  const linksQuery = useFinancierWarehouses(
    status === "ALL" ? undefined : status,
  );
  const offboard = useOffboardWarehouse();
  const [offboarding, setOffboarding] = useState<WarehouseLink | null>(null);

  const links = linksQuery.data?.items ?? [];

  const openOnboard = () =>
    openDrawer({
      component: <OnboardWarehouseForm onClose={closeDrawer} />,
      size: "45%",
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

  return (
    <div className="flex flex-col h-full p-6 gap-6 overflow-auto bg-[#F9FAFB]">
      <PageHeader
        eyebrow="Coverage"
        title="Warehouses"
        subtitle="Warehouses you've onboarded — clients storing here can pledge their receipts to you for financing."
        icon={<Buildings2 size={20} color="#fff" variant="Bold" />}
        actions={
          <ActionButton
            variant="primary"
            onClick={openOnboard}
            className="!bg-white !bg-none !text-[#3850d9] !shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)] hover:!bg-white/95"
          >
            <Add size={16} color="#3850d9" />
            Onboard Warehouse
          </ActionButton>
        }
      />

      <PillTabs
        layoutId="financier-warehouse-status"
        tabs={STATUS_TABS}
        active={status}
        onChange={setStatus}
      />

      <ListState
        loading={linksQuery.isLoading}
        error={linksQuery.isError}
        empty={links.length === 0}
        emptyTitle="No warehouses in this view"
        emptyMessage="Onboard a warehouse to start receiving pledges from its clients."
        emptyIcon={<Buildings2 size={22} color="#4A3AFF" variant="Bold" />}
        emptyAction={
          <ActionButton variant="primary" size="sm" onClick={openOnboard}>
            <Add size={14} color="#fff" />
            Onboard Warehouse
          </ActionButton>
        }
        onRetry={() => linksQuery.refetch()}
      />

      {!linksQuery.isLoading && !linksQuery.isError && links.length > 0 ? (
        <TableShell
          minWidth={920}
          headers={[
            "Warehouse",
            "Clients",
            "Total Stock Value",
            "Liened to You",
            "Signed",
            "Status",
            "",
          ]}
        >
          {links.map((link) => (
            <tr key={link.id} className={rowClass}>
              <td className={cellClass}>
                <span className="inline-flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#EFF8FF] flex-shrink-0">
                    <Buildings2 size={15} color="#175CD3" variant="Bold" />
                  </span>
                  <span>
                    <span className="font-semibold">{link.warehouse.name}</span>
                    {link.warehouse.location ? (
                      <span className="text-[#667085]">
                        {" "}
                        · {link.warehouse.location}
                      </span>
                    ) : null}
                  </span>
                </span>
              </td>
              <td className={`${cellClass} tabular-nums`}>
                {link.clientCount ?? "—"}
              </td>
              <td className={`${cellClass} tabular-nums`}>
                {formatNaira(link.totalStockValue)}
              </td>
              <td className={`${cellClass} tabular-nums font-semibold`}>
                {formatNaira(link.lienedValue)}
              </td>
              <td className={cellMuted}>
                {link.signedAt
                  ? new Date(link.signedAt).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "—"}
              </td>
              <td className="py-3.5 px-4">
                <StatusPill style={pillFor(link)} />
              </td>
              <td className="py-3.5 px-4">
                <div className="flex items-center justify-end">
                  {/*
                    Always offered on an active link — the modal explains why
                    it's blocked when liens are outstanding, so the capability
                    stays discoverable instead of silently disappearing.
                  */}
                  {link.status === "ACTIVE" ? (
                    <ActionButton
                      variant="ghostDanger"
                      size="sm"
                      disabled={offboard.isPending}
                      onClick={() => setOffboarding(link)}
                    >
                      Offboard
                    </ActionButton>
                  ) : isRejected(link) ? (
                    <span
                      className="text-xs text-[#667085] max-w-[200px] truncate inline-block"
                      title={link.decisionReason ?? undefined}
                    >
                      {link.decisionReason}
                    </span>
                  ) : (
                    <span className="text-sm text-[#98A2B3]">—</span>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </TableShell>
      ) : null}

      {/* Offboarding ends the relationship with that facility — confirm first. */}
      <Modal
        opened={Boolean(offboarding)}
        onClose={() => setOffboarding(null)}
        centered
        radius="lg"
        size="md"
        overlayProps={{ backgroundOpacity: 0.45, blur: 4 }}
        title={
          <span className="text-base font-semibold tracking-tight text-[#101828]">
            {blockedByLiens(offboarding)
              ? "Can't offboard yet"
              : "Offboard warehouse"}
          </span>
        }
        classNames={{ header: "!pb-2", content: "!shadow-2xl" }}
      >
        {blockedByLiens(offboarding) ? (
          /* Blocked — collateral is still sitting in this warehouse. */
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3 rounded-xl ring-1 ring-[#FEDF89]/70 bg-[radial-gradient(120%_120%_at_100%_0%,#FFF6E1_0%,#FFFFFF_55%)] p-3.5">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#FEDF89] flex-shrink-0">
                <Warning2 size={16} color="#B54708" variant="Bold" />
              </span>
              <p className="text-sm text-[#B54708] leading-relaxed">
                You still hold{" "}
                <span className="font-bold">
                  {formatNaira(offboarding?.lienedValue)}
                </span>{" "}
                of collateral at{" "}
                <span className="font-semibold">
                  {offboarding?.warehouse.name}
                </span>
                .
              </p>
            </div>
            <p className="text-sm text-[#667085] leading-relaxed">
              A warehouse can only be offboarded once none of your liens remain
              there. Those liens clear as the clients repay and you approve
              their release requests.
            </p>
            <div className="flex items-center justify-end gap-3">
              <ActionButton
                variant="subtle"
                onClick={() => setOffboarding(null)}
              >
                Close
              </ActionButton>
              <ActionButton
                variant="primary"
                onClick={() => {
                  setOffboarding(null);
                  router.push("/lien-operations");
                }}
              >
                View lien portfolio
              </ActionButton>
            </div>
          </div>
        ) : (
          /* Clear to offboard — confirm. */
          <div className="flex flex-col gap-4">
            <p className="text-sm text-[#667085] leading-relaxed">
              Stop financing at{" "}
              <span className="font-semibold text-[#101828]">
                {offboarding?.warehouse.name}
              </span>
              {offboarding?.warehouse.location
                ? ` (${offboarding.warehouse.location})`
                : ""}
              ?
            </p>
            <div className="rounded-xl border border-gray-100 bg-[#FCFCFD] divide-y divide-gray-100 text-xs">
              <div className="px-3.5 py-2.5 text-[#475467]">
                Clients storing there will{" "}
                <span className="font-semibold">
                  no longer be able to pledge
                </span>{" "}
                receipts to you.
              </div>
              <div className="px-3.5 py-2.5 text-[#475467]">
                Liens you hold elsewhere are unaffected. You can onboard this
                warehouse again later.
              </div>
            </div>
            <div className="flex items-center justify-end gap-3">
              <ActionButton
                variant="subtle"
                onClick={() => setOffboarding(null)}
                disabled={offboard.isPending}
              >
                Cancel
              </ActionButton>
              <ActionButton
                variant="danger"
                onClick={confirmOffboard}
                disabled={offboard.isPending}
              >
                {offboard.isPending ? "Offboarding…" : "Offboard warehouse"}
              </ActionButton>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
