"use client";

import { useState } from "react";
import { Skeleton } from "@mantine/core";
import { Danger, InfoCircle, Warning2 } from "iconsax-reactjs";

import { SystemActivitySeverity } from "@/src/api/types/admin-global";
import { useSystemActivity } from "@/src/hooks/admin-global/use-platform";
import { formatDate, formatDateTime } from "@/src/lib/format";
import { PillTabs } from "../shared/collateral-ui";
import { EmptyState } from "../shared/empty-state";
import { Pagination } from "../ui/data-table";
import { Page, PageHeader } from "../ui/page";
import { StatusBadge } from "../ui/status-badge";
import { semantic } from "../ui/tokens";

type SeverityTab = SystemActivitySeverity | "ALL";

const PAGE_SIZE = 50;

const relativeTime = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
};

/** Severity is a status encoding — icon + label, never colour alone. */
const SEVERITY = {
  INFO: {
    tone: "info",
    ink: semantic.info[700],
    bg: "bg-info-50",
    Icon: InfoCircle,
    label: "Info",
  },
  WARNING: {
    tone: "warning",
    ink: semantic.warning[700],
    bg: "bg-warning-50",
    Icon: Warning2,
    label: "Warning",
  },
  CRITICAL: {
    tone: "danger",
    ink: semantic.danger[700],
    bg: "bg-danger-50",
    Icon: Danger,
    label: "Critical",
  },
} as const;

/** Humanise "lien.force_released" → "Lien force released". */
const humanise = (type: string) => {
  const tail = type.split(".").slice(1).join(" ") || type;
  const words = tail.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/**
 * Global Admin › System Activity. The platform-wide audit stream —
 * onboardings, status changes, and force-releases across every tenant.
 */
export const SystemActivity = () => {
  const [tab, setTab] = useState<SeverityTab>("ALL");
  const [page, setPage] = useState(1);

  const query = useSystemActivity({
    ...(tab !== "ALL" ? { severity: tab } : {}),
    limit: PAGE_SIZE,
    ...(page > 1 ? { page } : {}),
  });

  const items = query.data?.items ?? [];
  const totalPages = query.data?.totalPages ?? 1;

  return (
    <Page>
      <PageHeader
        eyebrow="Platform"
        title="System activity"
        description="A chronological audit of everything that changed across the platform: who did it, to which institution, and when."
      />

      <section className="flex flex-col gap-3">
        <PillTabs
          layoutId="system-activity-tabs"
          tabs={[
            { key: "ALL" as SeverityTab, label: "All" },
            { key: "INFO" as SeverityTab, label: "Info" },
            { key: "WARNING" as SeverityTab, label: "Warning" },
            { key: "CRITICAL" as SeverityTab, label: "Critical" },
          ]}
          active={tab}
          onChange={(v) => {
            setTab(v);
            setPage(1);
          }}
        />

        <div className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
          {query.isLoading ? (
            <ul className="divide-y divide-gray-100">
              {Array.from({ length: 6 }).map((_, i) => (
                <li key={i} className="flex gap-3 px-5 py-4">
                  <Skeleton height={32} width={32} radius="md" />
                  <div className="flex flex-1 flex-col gap-2">
                    <Skeleton height={12} width="30%" radius="xl" />
                    <Skeleton height={10} width="70%" radius="xl" />
                  </div>
                </li>
              ))}
            </ul>
          ) : query.isError ? (
            <EmptyState
              tone="error"
              title="Couldn't load activity"
              description="Something went wrong talking to the server."
              action={
                <button
                  type="button"
                  onClick={() => query.refetch()}
                  className="text-sm font-medium text-brand-700 hover:underline"
                >
                  Try again
                </button>
              }
            />
          ) : items.length === 0 ? (
            <EmptyState
              title={tab === "ALL" ? "Nothing logged yet" : "No events at this severity"}
              description="Platform events will appear here as institutions and financiers operate."
            />
          ) : (
            <ol className="divide-y divide-gray-100">
              {items.map((item) => {
                const sev = SEVERITY[item.severity ?? "INFO"];
                return (
                  <li key={item.id} className="flex gap-3 px-5 py-4">
                    <span
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${sev.bg}`}
                    >
                      <sev.Icon size={16} color={sev.ink} />
                    </span>

                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-sm font-medium text-gray-900">
                          {humanise(item.type)}
                        </span>
                        <time
                          dateTime={item.at}
                          title={formatDateTime(item.at)}
                          className="shrink-0 whitespace-nowrap text-xs text-gray-500 tabular-nums"
                        >
                          {relativeTime(item.at)}
                        </time>
                      </div>
                      <p className="text-sm text-gray-600">{item.summary}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                        <StatusBadge tone={sev.tone} label={sev.label} />
                        {item.tenantName ? <span>{item.tenantName}</span> : null}
                        {item.actorName ? <span>by {item.actorName}</span> : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {!query.isError && totalPages > 1 && (
            <Pagination
              page={page}
              totalPages={totalPages}
              total={query.data?.total}
              onChange={setPage}
            />
          )}
        </div>
      </section>
    </Page>
  );
};
