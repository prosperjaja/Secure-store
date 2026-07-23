"use client";

import { useMemo, useState } from "react";
import { Money, ReceiptItem } from "iconsax-reactjs";

import { Lien, LienStatus } from "@/src/api/types/collateral";
import { useFinancierLiens } from "@/src/hooks/financier/use-financier-liens";
import { useDrawerContext } from "../providers/drawer-provider";
import { formatUnit } from "../request-withdrawal/fee-utils";
import { LienDetailDrawer } from "./lien-detail-drawer";
import {
  ListState,
  PILL,
  PageHeader,
  PillStyle,
  PillTabs,
  SearchInput,
  StatusPill,
  TableShell,
  cellClass,
  cellMuted,
  rowClass,
} from "../shared/collateral-ui";

const STATUS_PILLS: Record<LienStatus, PillStyle> = {
  ACTIVE: PILL.green("Active"),
  PARTIALLY_RELEASED: PILL.amber("Partially Released"),
  RELEASED: PILL.gray("Released"),
  FORCE_RELEASED: PILL.red("Force Released"),
};

const STATUS_TABS: { key: LienStatus | "ALL"; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "ACTIVE", label: "Active" },
  { key: "PARTIALLY_RELEASED", label: "Partially Released" },
  { key: "RELEASED", label: "Released" },
];

const formatDate = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

const formatNaira = (value?: string | null) => {
  const n = Number(value);
  if (!value || Number.isNaN(n)) return "—";
  return `₦${n.toLocaleString()}`;
};

/**
 * The financier's live book of liens. Liens are created automatically when a
 * pledge is accepted and lifted through approved release requests — there is
 * no manual "place lien" operation.
 */
export const LienPortfolio = () => {
  const { openDrawer, closeDrawer } = useDrawerContext();
  const [status, setStatus] = useState<LienStatus | "ALL">("ACTIVE");
  const [search, setSearch] = useState("");

  const openDetail = (lien: Lien) =>
    openDrawer({
      component: <LienDetailDrawer lien={lien} onClose={closeDrawer} />,
      size: "42%",
    });

  const liensQuery = useFinancierLiens(
    status === "ALL" ? undefined : { status },
  );

  const liens = useMemo(() => {
    const items = liensQuery.data?.items ?? [];
    if (!search.trim()) return items;
    const q = search.trim().toLowerCase();
    return items.filter(
      (l) =>
        l.client.name.toLowerCase().includes(q) ||
        l.receipt.receiptNumber.toLowerCase().includes(q) ||
        l.warehouse.name.toLowerCase().includes(q) ||
        l.receipt.commodity.toLowerCase().includes(q),
    );
  }, [liensQuery.data, search]);

  return (
    <div className="flex flex-col h-full p-6 gap-6 overflow-auto bg-[#F9FAFB]">
      <PageHeader
        eyebrow="Collateral book"
        title="Lien Portfolio"
        subtitle="Every commodity currently pledged to you as collateral — what you're holding, for whom, and what it's worth today. A lien appears when you accept a pledge and clears when you approve the client's release request."
        icon={<Money size={20} color="#fff" variant="Bold" />}
      />

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <PillTabs
          layoutId="lien-portfolio-status"
          tabs={STATUS_TABS}
          active={status}
          onChange={setStatus}
        />
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search client, receipt, warehouse, commodity…"
          className="w-80"
        />
      </div>

      <ListState
        loading={liensQuery.isLoading}
        error={liensQuery.isError}
        empty={liens.length === 0}
        emptyTitle="No liens in this view"
        emptyMessage="When you accept a client's pledge, the collateral it secures is listed here."
        emptyIcon={<ReceiptItem size={22} color="#4A3AFF" variant="Bold" />}
        onRetry={() => liensQuery.refetch()}
      />

      {!liensQuery.isLoading && !liensQuery.isError && liens.length > 0 ? (
        <TableShell
          minWidth={1020}
          headers={[
            "Receipt",
            "Client",
            "Warehouse",
            "Commodity",
            "Original Qty",
            "Remaining",
            "Current Valuation",
            "Placed",
            "Status",
            "",
          ]}
        >
          {liens.map((lien) => (
            <tr
              key={lien.id}
              onClick={() => openDetail(lien)}
              className={`${rowClass} cursor-pointer group`}
            >
              <td className={cellClass}>
                <span className="inline-flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#F4F3FF] flex-shrink-0">
                    <ReceiptItem size={14} color="#5925DC" variant="Bold" />
                  </span>
                  <span className="font-mono font-semibold text-xs tracking-wide group-hover:text-[#5925DC] transition-colors">
                    {lien.receipt.receiptNumber}
                  </span>
                </span>
              </td>
              <td className={`${cellClass} font-medium`}>{lien.client.name}</td>
              <td className={cellMuted}>{lien.warehouse.name}</td>
              <td className={cellClass}>
                {lien.receipt.commodity}
                {lien.receipt.grade ? (
                  <span className="text-[#667085]"> · {lien.receipt.grade}</span>
                ) : null}
              </td>
              <td className={`${cellClass} tabular-nums`}>
                {lien.quantity} {formatUnit(lien.receipt.unit)}
              </td>
              <td className={`${cellClass} tabular-nums font-medium`}>
                {lien.remainingQuantity} {formatUnit(lien.receipt.unit)}
              </td>
              <td className={`${cellClass} tabular-nums font-semibold`}>
                {formatNaira(lien.currentValuation)}
              </td>
              <td className={cellMuted}>{formatDate(lien.placedAt)}</td>
              <td className="py-3.5 px-4">
                <StatusPill
                  style={STATUS_PILLS[lien.status] ?? STATUS_PILLS.ACTIVE}
                />
              </td>
              <td className="py-3.5 px-4 text-right">
                <span className="text-xs font-semibold text-[#5925DC] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                  View
                </span>
              </td>
            </tr>
          ))}
        </TableShell>
      ) : null}
    </div>
  );
};
