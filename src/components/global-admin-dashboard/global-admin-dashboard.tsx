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
} from "iconsax-reactjs";

import { useAuth } from "../../contexts/auth-context";
import { formatGreeting } from "../../lib/greeting";
import {
  useGlobalOverview,
  useSystemActivity,
} from "../../hooks/admin-global/use-platform";
import { useDrawerContext } from "../providers/drawer-provider";
import { AddInstitutionForm } from "../institutions/add-institution-form";
import { UnpricedLiensNote } from "../lien-enforcement/unpriced-liens-note";
import { ChartCard, ChartEmpty, StatTile } from "../shared/analytics-ui";
import { Button } from "../ui/mantine/button";
import { Page, PageHeader } from "../ui/page";
import { brand, gray, semantic } from "../ui/tokens";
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
  INFO: semantic.info[500],
  WARNING: semantic.warning[500],
  CRITICAL: semantic.danger[500],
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
      title: "Add an institution",
      component: <AddInstitutionForm onClose={closeDrawer} />,
      size: "md",
    });

  const receiptTotal =
    (o?.receipts.active ?? 0) + (o?.receipts.liened ?? 0) || 1;

  return (
    <Page>
      <PageHeader
        eyebrow="Platform"
        title={formatGreeting(user?.firstName)}
        description="Every institution, financier and warehouse on SecureStore, and what they're holding right now."
        actions={
          <>
            <Button
              variant="default"
              size="md"
              onClick={() => router.push("/system-activities")}
              leftSection={<Activity size={16} color={gray[600]} />}
            >
              Activity
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={openCreateInstitution}
              leftSection={<Add size={16} color="#fff" />}
            >
              Add institution
            </Button>
          </>
        }
      />

      {/* Commercial + custody position */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatTile
          label="Under lien"
          value={naira(o?.collateral.totalLienedValue)}
          sub={
            o ? (
              <span className="flex flex-col gap-1">
                <span>
                  {o.collateral.activeLiens.toLocaleString()} active lien
                  {o.collateral.activeLiens === 1 ? "" : "s"}
                </span>
                {/* The value leaves unpriced liens out: say so. */}
                <UnpricedLiensNote count={o.collateral.unpricedLiens} />
              </span>
            ) : undefined
          }
          loading={loading}
          onClick={() => router.push("/lien-enforcement")}
          icon={<Receipt1 size={16} color={brand[700]} />}
        />
        <StatTile
          label="Institutions"
          value={o?.tenants.total ?? 0}
          sub={
            o
              ? `${o.tenants.active} active · ${o.tenants.suspended} suspended`
              : undefined
          }
          loading={loading}
          onClick={() => router.push("/institutions")}
          icon={<Buildings2 size={16} color={brand[700]} />}
        />
        <StatTile
          label="Financiers"
          value={o?.financiers.total ?? 0}
          sub={o ? `${o.financiers.active} active` : undefined}
          loading={loading}
          onClick={() => router.push("/financiers")}
          icon={<Bank size={16} color={brand[700]} />}
        />
        <StatTile
          label="Warehouses"
          value={o?.warehouses.total ?? 0}
          sub={o ? `${o.warehouses.active} operational` : undefined}
          loading={loading}
          onClick={() => router.push("/network-warehouses")}
          icon={<Building size={16} color={brand[700]} />}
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
          loading={loading}
          icon={<People size={16} color={brand[700]} />}
        />
      </div>

      {/* Throughput over time + where value sits */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-3">
        <div className="h-full min-w-0 xl:col-span-2">
          <NetworkTrendChart />
        </div>
        <TenantDistributionChart />
      </div>

      {/* Custody split + recent activity — equal-height columns. */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-3">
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
                    <span className="h-2.5 w-24 rounded bg-gray-100" />
                    <span className="h-2.5 w-16 rounded bg-gray-100" />
                  </div>
                  <span className="h-2 rounded-full bg-gray-100" />
                </div>
              ))}
              <div className="pt-2 mt-1 border-t border-gray-100 flex items-center justify-between">
                <span className="h-2.5 w-28 rounded bg-gray-100" />
                <span className="h-3 w-10 rounded bg-gray-100" />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {[
                {
                  label: "Free to move",
                  value: o?.receipts.active ?? 0,
                  color: brand[300],
                },
                {
                  label: "Under lien",
                  value: o?.receipts.liened ?? 0,
                  color: brand[700],
                },
              ].map((row) => {
                const pct = Math.round((row.value / receiptTotal) * 100);
                return (
                  <div key={row.label} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="inline-flex items-center gap-1.5 text-gray-600">
                        <span
                          aria-hidden
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: row.color }}
                        />
                        {row.label}
                      </span>
                      <span className="font-medium text-gray-900 tabular-nums">
                        {row.value.toLocaleString()}{" "}
                        <span className="text-gray-500">({pct}%)</span>
                      </span>
                    </div>
                    <span className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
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
                <span className="text-sm text-gray-500">Issued this month</span>
                <span className="text-sm font-semibold text-gray-900 tabular-nums">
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
            <Button
              variant="subtle"
              size="sm"
              onClick={() => router.push("/system-activities")}
            >
              View all
            </Button>
          }
        >
          {activityQuery.isLoading ? (
            <ul className="flex flex-col divide-y divide-gray-100">
              {Array.from({ length: 5 }).map((_, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0 animate-pulse"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-200 mt-1.5 flex-shrink-0" />
                  <div className="flex flex-col gap-1.5 flex-1">
                    <span
                      className="h-3 rounded bg-gray-100"
                      style={{ width: `${72 - i * 7}%` }}
                    />
                    <span className="h-2 w-24 rounded bg-gray-100" />
                  </div>
                  <span className="h-2 w-10 rounded bg-gray-100 mt-1" />
                </li>
              ))}
            </ul>
          ) : activityQuery.isError ? (
            <ChartEmpty
              height={140}
              className="flex-1"
              icon={<Activity size={18} color={semantic.danger[700]} />}
              title="Couldn't load activity"
              description="Something went wrong talking to the server."
              action={
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => activityQuery.refetch()}
                >
                  Try again
                </Button>
              }
            />
          ) : activity.length === 0 ? (
            <ChartEmpty
              height={140}
              className="flex-1"
              icon={<Activity size={18} color={gray[500]} />}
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
                        SEVERITY_INK[a.severity ?? "INFO"] ?? SEVERITY_INK.INFO,
                    }}
                  />
                  <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                    <span className="text-sm text-gray-900 leading-snug">
                      {a.summary}
                    </span>
                    {a.tenantName ? (
                      <span className="text-xs text-gray-500">
                        {a.tenantName}
                      </span>
                    ) : null}
                  </div>
                  <span className="shrink-0 whitespace-nowrap text-xs text-gray-500 tabular-nums">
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
    </Page>
  );
};
