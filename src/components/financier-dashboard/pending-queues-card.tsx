"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Skeleton } from "@mantine/core";
import { ArrowRight2 } from "iconsax-reactjs";

import { useFinancierPledges } from "../../hooks/financier/use-financier-pledges";
import { useFinancierReleaseRequests } from "../../hooks/financier/use-financier-release-requests";
import { formatDate, formatQtyUnit } from "../../lib/format";
import { PillTabs } from "../shared/collateral-ui";
import { EmptyState } from "../shared/empty-state";
import { Button } from "../ui/mantine/button";
import { Card } from "../ui/page";
import { brand } from "../ui/tokens";
import { formatNaira } from "./money";

type QueueTab = "pledges" | "releases";

/**
 * The financier's work queue: pledges and release requests awaiting a
 * decision, with a fast path into the review screen.
 */
export const PendingQueuesCard = () => {
  const router = useRouter();
  const [tab, setTab] = useState<QueueTab>("pledges");

  const pledgesQuery = useFinancierPledges({ status: "PENDING" });
  const releasesQuery = useFinancierReleaseRequests({ status: "PENDING" });

  const pledges = pledgesQuery.data?.items ?? [];
  const releases = releasesQuery.data?.items ?? [];

  const loading =
    tab === "pledges" ? pledgesQuery.isLoading : releasesQuery.isLoading;
  const empty = tab === "pledges" ? pledges.length === 0 : releases.length === 0;

  const openDesk = () => router.push("/pledge-requests");

  return (
    <Card
      title="Awaiting your decision"
      description="Pledges and release requests that need a response."
      className="h-full"
      flush
      actions={
        <PillTabs
          layoutId="dashboard-queue-tabs"
          tabs={[
            {
              key: "pledges" as QueueTab,
              label: "Pledges",
              count: pledgesQuery.data?.total ?? pledges.length,
            },
            {
              key: "releases" as QueueTab,
              label: "Releases",
              count: releasesQuery.data?.total ?? releases.length,
            },
          ]}
          active={tab}
          onChange={setTab}
        />
      }
    >
      {loading ? (
        <ul className="divide-y divide-gray-100">
          {Array.from({ length: 3 }).map((_, i) => (
            <li key={i} className="flex items-center gap-3 px-5 py-3.5">
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton height={11} width="40%" radius="xl" />
                <Skeleton height={9} width="60%" radius="xl" />
              </div>
              <Skeleton height={28} width={70} radius="md" />
            </li>
          ))}
        </ul>
      ) : empty ? (
        <EmptyState
          title="All clear"
          description={
            tab === "pledges"
              ? "New pledges from clients in your onboarded warehouses will land here."
              : "Client requests to lift liens will land here."
          }
        />
      ) : (
        <>
          <ul className="divide-y divide-gray-100">
            {tab === "pledges"
              ? pledges.slice(0, 5).map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-sm font-medium text-gray-900">
                        {p.client.name}
                      </span>
                      <span className="truncate text-xs text-gray-500">
                        <span className="tabular-nums">
                          {p.receipt.receiptNumber}
                        </span>{" "}
                        · {formatQtyUnit(p.quantity, p.receipt.unit)} ·{" "}
                        <span className="font-medium text-gray-700 tabular-nums">
                          {formatNaira(p.valuationAtPledge)}
                        </span>
                        <span className="sm:hidden">
                          {" "}
                          · expires {formatDate(p.expiresAt)}
                        </span>
                      </span>
                    </div>
                    <span className="hidden shrink-0 whitespace-nowrap text-xs text-gray-500 sm:inline">
                      Expires {formatDate(p.expiresAt)}
                    </span>
                    <Button variant="default" size="sm" onClick={openDesk}>
                      Review
                    </Button>
                  </li>
                ))
              : releases.slice(0, 5).map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-sm font-medium text-gray-900">
                        {r.client.name}
                      </span>
                      <span className="truncate text-xs text-gray-500">
                        {r.lines.length} receipt
                        {r.lines.length === 1 ? "" : "s"} · wants release by{" "}
                        {formatDate(r.requestedDate)}
                      </span>
                    </div>
                    <Button variant="default" size="sm" onClick={openDesk}>
                      Review
                    </Button>
                  </li>
                ))}
          </ul>
          <div className="border-t border-gray-100 px-5 py-3">
            <button
              type="button"
              onClick={openDesk}
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
            >
              Open the review desk
              <ArrowRight2 size={14} color={brand[700]} />
            </button>
          </div>
        </>
      )}
    </Card>
  );
};
