"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Skeleton } from "@mantine/core";
import { ArrowRight, ReceiptItem, Unlock } from "iconsax-reactjs";

import { useFinancierPledges } from "../../hooks/financier/use-financier-pledges";
import { useFinancierReleaseRequests } from "../../hooks/financier/use-financier-release-requests";
import { formatUnit } from "../request-withdrawal/fee-utils";
import { ActionButton, PillTabs } from "../shared/collateral-ui";

const formatDate = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
      })
    : "—";

const formatNaira = (value?: string | null) => {
  const n = Number(value);
  if (!value || Number.isNaN(n)) return "—";
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`;
  return `₦${n.toLocaleString()}`;
};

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

  return (
    <div className="rounded-2xl ring-1 ring-[#E0DDFF]/60 bg-[radial-gradient(140%_140%_at_0%_0%,#F4F3FF_0%,#FFFFFF_45%)] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] p-5 flex flex-col gap-4 h-full">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="text-sm font-semibold text-[#101828] flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-[#7a4cff] to-[#5925DC] shadow-[0_6px_14px_-6px_rgba(122,76,255,0.6)]">
            <ReceiptItem size={15} color="#fff" variant="Bold" />
          </span>
          Awaiting your decision
        </h3>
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
      </div>

      {loading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-xl border border-gray-100 px-3.5 py-3"
            >
              <Skeleton height={32} width={32} radius="md" />
              <div className="flex flex-col gap-1.5 flex-1">
                <Skeleton height={11} width="40%" radius="xl" />
                <Skeleton height={9} width="60%" radius="xl" />
              </div>
              <Skeleton height={26} width={70} radius="md" />
            </div>
          ))}
        </div>
      ) : empty ? (
        <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#EEF2FF] ring-1 ring-inset ring-[#E0E7FF]">
            {tab === "pledges" ? (
              <ReceiptItem size={20} color="#4A3AFF" variant="Bold" />
            ) : (
              <Unlock size={20} color="#4A3AFF" variant="Bold" />
            )}
          </span>
          <p className="text-sm font-semibold text-[#101828]">All clear</p>
          <p className="text-xs text-[#667085] max-w-xs">
            {tab === "pledges"
              ? "New pledges from clients in your onboarded warehouses will land here."
              : "Client requests to lift liens will land here."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {tab === "pledges"
            ? pledges.slice(0, 5).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-3.5 py-3 hover:border-[#E0DDFF] hover:shadow-[0_4px_12px_-6px_rgba(122,76,255,0.25)] transition-all"
                >
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#F4F3FF] flex-shrink-0">
                    <ReceiptItem size={15} color="#5925DC" variant="Bold" />
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                    <span className="text-sm font-semibold text-[#101828] truncate">
                      {p.client.name}
                    </span>
                    <span className="text-xs text-[#667085] truncate">
                      <span className="font-mono">
                        {p.receipt.receiptNumber}
                      </span>{" "}
                      · {p.quantity} {formatUnit(p.receipt.unit)} ·{" "}
                      <span className="font-semibold text-[#101828]">
                        {formatNaira(p.valuationAtPledge)}
                      </span>
                    </span>
                  </div>
                  <span className="text-[11px] text-[#98A2B3] whitespace-nowrap shrink-0">
                    exp. {formatDate(p.expiresAt)}
                  </span>
                  <ActionButton
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push("/pledge-requests")}
                  >
                    Review
                  </ActionButton>
                </div>
              ))
            : releases.slice(0, 5).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-3.5 py-3 hover:border-[#FEDF89] hover:shadow-[0_4px_12px_-6px_rgba(220,104,3,0.25)] transition-all"
                >
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#FFFAEB] flex-shrink-0">
                    <Unlock size={15} color="#B54708" variant="Bold" />
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                    <span className="text-sm font-semibold text-[#101828] truncate">
                      {r.client.name}
                    </span>
                    <span className="text-xs text-[#667085] truncate">
                      {r.lines.length} receipt{r.lines.length === 1 ? "" : "s"}{" "}
                      · wants release by {formatDate(r.requestedDate)}
                    </span>
                  </div>
                  <ActionButton
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push("/pledge-requests")}
                  >
                    Review
                  </ActionButton>
                </div>
              ))}

          <button
            type="button"
            onClick={() => router.push("/pledge-requests")}
            className="flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-[#5925DC] hover:bg-[#F4F3FF] transition-colors cursor-pointer"
          >
            Open the review desk
            <ArrowRight size={14} color="#5925DC" />
          </button>
        </div>
      )}
    </div>
  );
};
