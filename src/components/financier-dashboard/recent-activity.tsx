"use client";

import { ReactNode } from "react";
import { Skeleton } from "@mantine/core";
import {
  Activity,
  Box1,
  CloseCircle,
  Judge,
  ReceiptItem,
  Slash,
  TickCircle,
  Unlock,
} from "iconsax-reactjs";

import { FinancierDashboardSummary } from "../../api/types/collateral";

type ActivityMeta = {
  label: string;
  color: string;
  bg: string;
  icon: ReactNode;
};

const meta = (
  label: string,
  color: string,
  bg: string,
  icon: ReactNode,
): ActivityMeta => ({ label, color, bg, icon });

const ACTIVITY_META: Record<string, ActivityMeta> = {
  "pledge.created": meta(
    "Pledge Received",
    "#B54708",
    "bg-[#FFFAEB]",
    <ReceiptItem size={15} color="#B54708" variant="Bold" />,
  ),
  "pledge.accepted": meta(
    "Pledge Accepted",
    "#067647",
    "bg-[#ECFDF3]",
    <TickCircle size={15} color="#067647" variant="Bold" />,
  ),
  "pledge.rejected": meta(
    "Pledge Rejected",
    "#B42318",
    "bg-[#FEF3F2]",
    <CloseCircle size={15} color="#B42318" variant="Bold" />,
  ),
  "pledge.expired": meta(
    "Pledge Expired",
    "#475467",
    "bg-[#F2F4F7]",
    <Slash size={15} color="#475467" variant="Bold" />,
  ),
  "pledge.cancelled": meta(
    "Pledge Cancelled",
    "#475467",
    "bg-[#F2F4F7]",
    <CloseCircle size={15} color="#475467" variant="Bold" />,
  ),
  "release.requested": meta(
    "Release Requested",
    "#B54708",
    "bg-[#FFFAEB]",
    <Unlock size={15} color="#B54708" variant="Bold" />,
  ),
  "release.approved": meta(
    "Release Approved",
    "#067647",
    "bg-[#ECFDF3]",
    <Unlock size={15} color="#067647" variant="Bold" />,
  ),
  "release.rejected": meta(
    "Release Rejected",
    "#B42318",
    "bg-[#FEF3F2]",
    <CloseCircle size={15} color="#B42318" variant="Bold" />,
  ),
  "release.cancelled": meta(
    "Release Cancelled",
    "#475467",
    "bg-[#F2F4F7]",
    <CloseCircle size={15} color="#475467" variant="Bold" />,
  ),
  "lien.force_released": meta(
    "Lien Force-Released",
    "#B42318",
    "bg-[#FEF3F2]",
    <Judge size={15} color="#B42318" variant="Bold" />,
  ),
  "deposit.created": meta(
    "New Deposit",
    "#175CD3",
    "bg-[#EFF8FF]",
    <Box1 size={15} color="#175CD3" variant="Bold" />,
  ),
  "withdrawal.blocked_by_lien": meta(
    "Withdrawal Blocked",
    "#B42318",
    "bg-[#FEF3F2]",
    <Slash size={15} color="#B42318" variant="Bold" />,
  ),
};

const FALLBACK_META = meta(
  "Activity",
  "#475467",
  "bg-[#F2F4F7]",
  <Activity size={15} color="#475467" variant="Bold" />,
);

const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

/** BE summaries embed raw unit enums — normalise for display. */
const prettySummary = (s: string) =>
  s
    .replace(/METRIC_TONS?/g, "MT")
    .replace(/KILOGRAMS?/g, "kg")
    .replace(/LITRES?|LITERS?/g, "L");

type RecentActivityProps = {
  items?: FinancierDashboardSummary["recentActivity"];
  loading?: boolean;
};

export const RecentActivity = ({ items, loading }: RecentActivityProps) => {
  return (
    <div className="rounded-2xl ring-1 ring-[#FEDF89]/40 bg-[radial-gradient(140%_140%_at_0%_0%,#FFF6E1_0%,#FFFFFF_40%)] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] p-5 h-full w-full">
      <h3 className="text-sm font-semibold text-[#101828] mb-4 flex items-center gap-2.5">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-[#FDB022] to-[#DC6803] shadow-[0_6px_14px_-6px_rgba(220,104,3,0.55)]">
          <Activity size={15} color="#fff" variant="Bold" />
        </span>
        Recent Activity
      </h3>

      {loading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-3.5 py-3"
            >
              <Skeleton height={32} width={32} radius="md" />
              <div className="flex flex-col gap-1.5 flex-1">
                <Skeleton height={11} width="35%" radius="xl" />
                <Skeleton height={9} width="65%" radius="xl" />
              </div>
            </div>
          ))}
        </div>
      ) : !items || items.length === 0 ? (
        <p className="text-sm text-[#667085]">
          Activity in your onboarded warehouses will appear here.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((activity, i) => {
            const m = ACTIVITY_META[activity.type] ?? FALLBACK_META;
            return (
              <div
                key={i}
                className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-3.5 py-2.5 hover:shadow-[0_4px_12px_-8px_rgba(16,24,40,0.15)] transition-shadow"
              >
                <span
                  className={`inline-flex items-center justify-center w-8 h-8 rounded-lg flex-shrink-0 ${m.bg}`}
                >
                  {m.icon}
                </span>
                <div className="flex flex-col gap-0 min-w-0 flex-1">
                  <span
                    className="text-sm font-semibold"
                    style={{ color: m.color }}
                  >
                    {m.label}
                  </span>
                  <span className="text-xs text-[#667085] truncate">
                    {prettySummary(activity.summary)}
                  </span>
                </div>
                <span className="text-[11px] text-[#98A2B3] whitespace-nowrap shrink-0">
                  {timeAgo(activity.at)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
