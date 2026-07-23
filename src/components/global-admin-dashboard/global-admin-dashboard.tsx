"use client";

import { useRouter } from "next/navigation";
import {
  Activity,
  Add,
  Bank,
  Building,
  Buildings2,
  People,
  Receipt1,
  ShieldTick,
} from "iconsax-reactjs";

import { useAuth } from "../../contexts/auth-context";
import { formatGreeting } from "../../lib/greeting";
import {
  useGlobalOverview,
  useSystemActivity,
} from "../../hooks/admin-global/use-platform";
import { useDrawerContext } from "../providers/drawer-provider";
import { AddInstitutionForm } from "../institutions/add-institution-form";
import { ActionButton, PageHeader } from "../shared/collateral-ui";
import { ChartCard, ChartEmpty, StatTile } from "../shared/analytics-ui";
import { InstitutionsTableCard } from "./institutions-table-card";
import { NetworkTrendChart } from "./network-trend-chart";
import { TenantDistributionChart } from "./tenant-distribution-chart";

const naira = (v?: string | null) => {
  const n = Number(v);
  if (v == null || Number.isNaN(n)) return "₦0";
  if (n >= 1_000_000_000) return `₦${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`;
  return `₦${n.toLocaleString()}`;
};

const relativeTime = (iso: string) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
};

/** Severity is a status encoding — a dot plus the summary text, never colour alone. */
const SEVERITY_INK: Record<string, string> = {
  INFO: "#175CD3",
  WARNING: "#B54708",
  CRITICAL: "#B42318",
};

/**
 * Global Admin dashboard — the platform operator's control tower: the two
 * commercial relationships (institutions and financiers), what the network
 * is holding, and what changed recently.
 */
export const GlobalAdminDashboard = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { openDrawer, closeDrawer } = useDrawerContext();

  const overviewQuery = useGlobalOverview();
  // Five keeps this column the same height as the custody card beside it.
  const activityQuery = useSystemActivity({ limit: 5 });

  const o = overviewQuery.data;
  const loading = overviewQuery.isLoading;
  const activity = activityQuery.data?.items ?? [];

  const openCreateInstitution = () =>
    openDrawer({
      component: <AddInstitutionForm onClose={closeDrawer} />,
      size: "42%",
    });

  const receiptTotal =
    (o?.receipts.active ?? 0) + (o?.receipts.liened ?? 0) || 1;

  return (
    <div className="relative flex-1 flex flex-col overflow-auto">
      <div className="relative z-10 flex flex-col gap-5 p-6">
        <PageHeader
          eyebrow="Platform operator"
          title={formatGreeting(user?.firstName)}
          subtitle="Every institution, financier and warehouse on SecureStore — and what they're holding right now."
          icon={<ShieldTick size={20} color="#fff" variant="Bold" />}
          actions={
            <>
              <ActionButton
                variant="subtle"
                onClick={() => router.push("/system-activities")}
                className="!bg-white/10 !text-white !border-white/20 hover:!bg-white/20"
              >
                <Activity size={15} color="#fff" />
                Activity
              </ActionButton>
              <ActionButton
                variant="primary"
                onClick={openCreateInstitution}
                className="!bg-white !bg-none !text-[#3850d9] !shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)] hover:!bg-white/95"
              >
                <Add size={16} color="#3850d9" />
                Add Institution
              </ActionButton>
            </>
          }
        />

        {/* Commercial + custody position */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
          <StatTile
            label="Collateral under lien"
            value={naira(o?.collateral.totalLienedValue)}
            sub={o ? `${o.collateral.activeLiens} active liens` : undefined}
            tone="violet"
            loading={loading}
            icon={<Receipt1 size={16} color="#fff" variant="Bold" />}
          />
          <StatTile
            label="Institutions"
            value={o?.tenants.total ?? 0}
            sub={
              o
                ? `${o.tenants.active} active · ${o.tenants.suspended} suspended`
                : undefined
            }
            tone="blue"
            loading={loading}
            onClick={() => router.push("/institutions")}
            icon={<Buildings2 size={16} color="#fff" variant="Bold" />}
          />
          <StatTile
            label="Financiers"
            value={o?.financiers.total ?? 0}
            sub={o ? `${o.financiers.active} active` : undefined}
            tone="teal"
            loading={loading}
            onClick={() => router.push("/financiers")}
            icon={<Bank size={16} color="#fff" variant="Bold" />}
          />
          <StatTile
            label="Warehouses"
            value={o?.warehouses.total ?? 0}
            sub={o ? `${o.warehouses.active} operational` : undefined}
            tone="amber"
            loading={loading}
            onClick={() => router.push("/network-warehouses")}
            icon={<Building size={16} color="#fff" variant="Bold" />}
          />
          <StatTile
            label="People"
            value={
              o ? (o.people.managers + o.people.clients).toLocaleString() : 0
            }
            sub={
              o
                ? `${o.people.managers} managers · ${o.people.clients} clients`
                : undefined
            }
            tone="pink"
            loading={loading}
            icon={<People size={16} color="#fff" variant="Bold" />}
          />
        </div>

        {/* Throughput over time + where value sits */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="xl:col-span-2 h-full">
            <NetworkTrendChart />
          </div>
          <TenantDistributionChart />
        </div>

        {/* Custody split + recent activity — equal-height columns. */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <ChartCard
            title="Receipts in custody"
            subtitle="How much of the book is encumbered."
            className="h-full"
          >
            {loading ? (
              <div className="flex flex-col gap-3 animate-pulse">
                {[0, 1].map((i) => (
                  <div key={i} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="h-2.5 w-24 rounded bg-[#F2F4F7]" />
                      <span className="h-2.5 w-16 rounded bg-[#F2F4F7]" />
                    </div>
                    <span className="h-2 rounded-full bg-[#F2F4F7]" />
                  </div>
                ))}
                <div className="pt-2 mt-1 border-t border-gray-100 flex items-center justify-between">
                  <span className="h-2.5 w-28 rounded bg-[#F2F4F7]" />
                  <span className="h-3 w-10 rounded bg-[#F2F4F7]" />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {[
                  {
                    label: "Free to move",
                    value: o?.receipts.active ?? 0,
                    color: "#0E9384",
                  },
                  {
                    label: "Under lien",
                    value: o?.receipts.liened ?? 0,
                    color: "#5925DC",
                  },
                ].map((row) => {
                  const pct = Math.round((row.value / receiptTotal) * 100);
                  return (
                    <div key={row.label} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#475467]">
                          <span
                            aria-hidden
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: row.color }}
                          />
                          {row.label}
                        </span>
                        <span className="font-semibold text-[#101828] tabular-nums">
                          {row.value.toLocaleString()}{" "}
                          <span className="text-[#98A2B3] font-medium">
                            ({pct}%)
                          </span>
                        </span>
                      </div>
                      <span className="h-2 rounded-full bg-[#F2F4F7] overflow-hidden">
                        <span
                          className="block h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: row.color,
                          }}
                        />
                      </span>
                    </div>
                  );
                })}
                <div className="pt-2 mt-1 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-xs text-[#667085]">
                    Issued this month
                  </span>
                  <span className="text-sm font-bold text-[#101828] tabular-nums">
                    {(o?.receipts.issuedThisMonth ?? 0).toLocaleString()}
                  </span>
                </div>
              </div>
            )}
          </ChartCard>

          <ChartCard
            title="Recent activity"
            subtitle="The latest platform-wide events."
            className="xl:col-span-2 h-full"
            action={
              <ActionButton
                variant="ghost"
                size="sm"
                onClick={() => router.push("/system-activities")}
              >
                View all
              </ActionButton>
            }
          >
            {activityQuery.isLoading ? (
              <ul className="flex flex-col divide-y divide-gray-100">
                {Array.from({ length: 5 }).map((_, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0 animate-pulse"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E4E7EC] mt-1.5 flex-shrink-0" />
                    <div className="flex flex-col gap-1.5 flex-1">
                      <span
                        className="h-3 rounded bg-[#F2F4F7]"
                        style={{ width: `${72 - i * 7}%` }}
                      />
                      <span className="h-2 w-24 rounded bg-[#F2F4F7]" />
                    </div>
                    <span className="h-2 w-10 rounded bg-[#F2F4F7] mt-1" />
                  </li>
                ))}
              </ul>
            ) : activityQuery.isError ? (
              <ChartEmpty
                height={140}
                className="flex-1"
                icon={<Activity size={19} color="#D92D20" variant="Bold" />}
                title="Couldn't load activity"
                description="Something went wrong talking to the server."
                action={
                  <ActionButton
                    variant="subtle"
                    size="sm"
                    onClick={() => activityQuery.refetch()}
                  >
                    Try again
                  </ActionButton>
                }
              />
            ) : activity.length === 0 ? (
              <ChartEmpty
                height={140}
                className="flex-1"
                icon={<Activity size={19} color="#5925DC" variant="Bold" />}
                title="No activity yet"
                description="Onboardings, approvals and status changes across the platform will stream in here."
              />
            ) : (
              <ul className="flex flex-col divide-y divide-gray-100">
                {activity.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <span
                      aria-hidden
                      className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0"
                      style={{
                        backgroundColor:
                          SEVERITY_INK[a.severity ?? "INFO"] ?? "#175CD3",
                      }}
                    />
                    <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                      <span className="text-sm text-[#101828] leading-snug">
                        {a.summary}
                      </span>
                      {a.tenantName ? (
                        <span className="text-[11px] text-[#98A2B3]">
                          {a.tenantName}
                        </span>
                      ) : null}
                    </div>
                    <span className="text-[11px] text-[#98A2B3] whitespace-nowrap shrink-0">
                      {relativeTime(a.at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </ChartCard>
        </div>

        {/* The register closes the page — browse here, manage on its own page. */}
        <InstitutionsTableCard />
      </div>
    </div>
  );
};
