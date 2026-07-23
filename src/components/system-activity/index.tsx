"use client";

import { useState } from "react";
import {
  Activity,
  Buildings2,
  Danger,
  InfoCircle,
  Warning2,
} from "iconsax-reactjs";

import { SystemActivitySeverity } from "@/src/api/types/admin-global";
import { useSystemActivity } from "@/src/hooks/admin-global/use-platform";
import {
  ListState,
  PageHeader,
  PillTabs,
} from "../shared/collateral-ui";

type SeverityTab = SystemActivitySeverity | "ALL";

const relativeTime = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

/** Severity is a status encoding — icon + label, never colour alone. */
const SEVERITY = {
  INFO: {
    color: "#175CD3",
    bg: "bg-[#EFF8FF]",
    ring: "border-[#B2DDFF]",
    Icon: InfoCircle,
    label: "Info",
  },
  WARNING: {
    color: "#B54708",
    bg: "bg-[#FFFAEB]",
    ring: "border-[#FEDF89]",
    Icon: Warning2,
    label: "Warning",
  },
  CRITICAL: {
    color: "#B42318",
    bg: "bg-[#FEF3F2]",
    ring: "border-[#FDA29B]",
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

  const query = useSystemActivity({
    ...(tab !== "ALL" ? { severity: tab } : {}),
    limit: 50,
  });

  const items = query.data?.items ?? [];

  return (
    <div className="relative flex-1 flex flex-col overflow-auto">
      <div className="relative z-10 flex flex-col gap-5 p-6">
        <PageHeader
          eyebrow="Platform"
          title="System Activity"
          subtitle="A chronological audit of everything that changed across the platform — who did it, to which institution, and when."
          icon={<Activity size={20} color="#fff" variant="Bold" />}
        />

        <PillTabs
          layoutId="system-activity-tabs"
          tabs={[
            { key: "ALL" as SeverityTab, label: "All" },
            { key: "INFO" as SeverityTab, label: "Info" },
            { key: "WARNING" as SeverityTab, label: "Warning" },
            { key: "CRITICAL" as SeverityTab, label: "Critical" },
          ]}
          active={tab}
          onChange={setTab}
        />

        <ListState
          loading={query.isLoading}
          error={query.isError}
          empty={items.length === 0}
          emptyTitle="Nothing logged yet"
          emptyMessage="Platform events will appear here as institutions and financiers operate."
          emptyIcon={<Activity size={22} color="#5925DC" variant="Bold" />}
          onRetry={() => query.refetch()}
        />

        {query.isLoading ? null : items.length > 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] p-2">
            <ol className="flex flex-col">
              {items.map((item, i) => {
                const sev = SEVERITY[item.severity ?? "INFO"];
                const isLast = i === items.length - 1;
                return (
                  <li key={item.id} className="flex gap-3 px-3 py-3">
                    {/* Rail */}
                    <div className="flex flex-col items-center flex-shrink-0">
                      <span
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border ${sev.bg} ${sev.ring}`}
                      >
                        <sev.Icon
                          size={15}
                          color={sev.color}
                          variant="Bold"
                        />
                      </span>
                      {!isLast && (
                        <span className="w-px flex-1 mt-1.5 bg-gray-100" />
                      )}
                    </div>

                    <div className="flex flex-col gap-0.5 min-w-0 flex-1 pb-1">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-[#101828] truncate">
                          {humanise(item.type)}
                        </span>
                        <span className="text-[11px] text-[#98A2B3] whitespace-nowrap shrink-0">
                          {relativeTime(item.at)}
                        </span>
                      </div>
                      <p className="text-xs text-[#667085] leading-relaxed">
                        {item.summary}
                      </p>
                      <div className="flex items-center gap-3 flex-wrap mt-0.5">
                        {item.tenantName ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#667085]">
                            <Buildings2 size={11} color="#98A2B3" />
                            {item.tenantName}
                          </span>
                        ) : null}
                        {item.actorName ? (
                          <span className="text-[11px] text-[#98A2B3]">
                            by {item.actorName}
                          </span>
                        ) : null}
                        <span
                          className="text-[10px] font-bold uppercase tracking-wider"
                          style={{ color: sev.color }}
                        >
                          {sev.label}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : null}
      </div>
    </div>
  );
};
