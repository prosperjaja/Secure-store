"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@mantine/core";

import { Page } from "@/src/components/ui/page";
import { useAuth } from "@/src/contexts/auth-context";
import { UserRole } from "@/src/types/auth";

/** The shape of a dashboard while it loads: heading, figures, a chart. */
const DashboardSkeleton = () => (
  <Page>
    <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading your dashboard">
      <Skeleton height={14} width={90} radius="xl" />
      <Skeleton height={30} width="min(320px, 70%)" radius="md" />
      <Skeleton height={14} width="min(440px, 90%)" radius="xl" />
    </div>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} height={112} radius="lg" />
      ))}
    </div>
    <Skeleton height={300} radius="lg" />
  </Page>
);

// Each role downloads only its own dashboard. (next/dynamic needs its
// options written out as an object literal at each call.)
const ClientDashboard = dynamic(
  () =>
    import("@/src/components/client-dashboard/client-dashboard").then(
      (m) => m.ClientDashboard,
    ),
  { loading: () => <DashboardSkeleton /> },
);
const WarehouseManagerDashboard = dynamic(
  () =>
    import("@/src/components/warehouse-manager-dashboard").then(
      (m) => m.WarehouseManagerDashboard,
    ),
  { loading: () => <DashboardSkeleton /> },
);
const TenantAdminDashboard = dynamic(
  () =>
    import(
      "@/src/components/tenant-admin-dashboard/tenant-admin-dashboard"
    ).then((m) => m.TenantAdminDashboard),
  { loading: () => <DashboardSkeleton /> },
);
const FinancierDashboard = dynamic(
  () =>
    import("@/src/components/financier-dashboard").then(
      (m) => m.FinancierDashboard,
    ),
  { loading: () => <DashboardSkeleton /> },
);
const GlobalAdminDashboard = dynamic(
  () =>
    import("@/src/components/global-admin-dashboard").then(
      (m) => m.GlobalAdminDashboard,
    ),
  { loading: () => <DashboardSkeleton /> },
);

const Dashboard = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) return <DashboardSkeleton />;

  switch (user?.role) {
    case UserRole.WAREHOUSE_MANAGER:
      return <WarehouseManagerDashboard />;
    case UserRole.TENANT_ADMIN:
      return <TenantAdminDashboard />;
    case UserRole.FINANCIER:
      return <FinancierDashboard />;
    case UserRole.GLOBAL_ADMIN:
      return <GlobalAdminDashboard />;
    case UserRole.CLIENT:
    default:
      // An unknown role gets the client's view, as before.
      return <ClientDashboard />;
  }
};

export default Dashboard;
