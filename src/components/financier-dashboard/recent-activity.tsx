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
import { formatDateTime } from "../../lib/format";
import { EmptyState } from "../shared/empty-state";
import { Card } from "../ui/page";
import { gray, semantic } from "../ui/tokens";

type Tone = "warning" | "success" | "danger" | "info" | "neutral";

const TONE: Record<Tone, { bg: string; ink: string }> = {
  warning: { bg: "bg-warning-50", ink: semantic.warning[700] },
  success: { bg: "bg-success-50", ink: semantic.success[700] },
  danger: { bg: "bg-danger-50", ink: semantic.danger[700] },
  info: { bg: "bg-info-50", ink: semantic.info[700] },
  neutral: { bg: "bg-gray-100", ink: gray[600] },
};

type ActivityMeta = {
  label: string;
  tone: Tone;
  Icon: typeof Activity;
};

const ACTIVITY_META: Record<string, ActivityMeta> = {
  "pledge.created": { label: "Pledge received", tone: "warning", Icon: ReceiptItem },
  "pledge.accepted": { label: "Pledge accepted", tone: "success", Icon: TickCircle },
  "pledge.rejected": { label: "Pledge rejected", tone: "danger", Icon: CloseCircle },
  "pledge.expired": { label: "Pledge expired", tone: "neutral", Icon: Slash },
  "pledge.cancelled": { label: "Pledge cancelled", tone: "neutral", Icon: CloseCircle },
  "release.requested": { label: "Release requested", tone: "warning", Icon: Unlock },
  "release.approved": { label: "Release approved", tone: "success", Icon: Unlock },
  "release.rejected": { label: "Release rejected", tone: "danger", Icon: CloseCircle },
  "release.cancelled": { label: "Release cancelled", tone: "neutral", Icon: CloseCircle },
  "lien.force_released": { label: "Lien force-released", tone: "danger", Icon: Judge },
  "deposit.created": { label: "New deposit", tone: "info", Icon: Box1 },
  "withdrawal.blocked_by_lien": { label: "Withdrawal blocked", tone: "danger", Icon: Slash },
};

const FALLBACK_META: ActivityMeta = {
  label: "Activity",
  tone: "neutral",
  Icon: Activity,
};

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

const IconChip = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <span
    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${TONE[tone].bg}`}
  >
    {children}
  </span>
);

export const RecentActivity = ({ items, loading }: RecentActivityProps) => (
  <Card
    title="Recent activity"
    description="Pledges, releases and deposits across your onboarded warehouses."
    flush
  >
    {loading ? (
      <ul className="divide-y divide-gray-100">
        {Array.from({ length: 4 }).map((_, i) => (
          <li key={i} className="flex items-center gap-3 px-5 py-3">
            <Skeleton height={32} width={32} radius="md" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton height={11} width="35%" radius="xl" />
              <Skeleton height={9} width="65%" radius="xl" />
            </div>
          </li>
        ))}
      </ul>
    ) : !items || items.length === 0 ? (
      <EmptyState
        compact
        title="No activity yet"
        description="Activity in your onboarded warehouses will appear here."
      />
    ) : (
      <ul className="divide-y divide-gray-100">
        {items.map((activity, i) => {
          const m = ACTIVITY_META[activity.type] ?? FALLBACK_META;
          return (
            <li key={i} className="flex items-center gap-3 px-5 py-3">
              <IconChip tone={m.tone}>
                <m.Icon size={16} color={TONE[m.tone].ink} />
              </IconChip>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-medium text-gray-900">
                  {m.label}
                </span>
                <span className="truncate text-xs text-gray-500">
                  {prettySummary(activity.summary)}
                </span>
              </div>
              <time
                dateTime={activity.at}
                title={formatDateTime(activity.at)}
                className="shrink-0 whitespace-nowrap text-xs text-gray-500 tabular-nums"
              >
                {timeAgo(activity.at)}
              </time>
            </li>
          );
        })}
      </ul>
    )}
  </Card>
);
