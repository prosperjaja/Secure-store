"use client";

import { ClientDashboard } from "@/src/components/client-dashboard/client-dashboard";
import { WarehouseManagerDashboard } from "@/src/components/warehouse-manager-dashboard";
import { TenantAdminDashboard } from "@/src/components/tenant-admin-dashboard/tenant-admin-dashboard";
import { FinancierDashboard } from "@/src/components/financier-dashboard";
import { GlobalAdminDashboard } from "@/src/components/global-admin-dashboard";
import { useAuth } from "@/src/contexts/auth-context";
import { UserRole } from "@/src/types/auth";

const Dashboard = () => {
  const { user, isLoading } = useAuth();

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-600">Loading...</p>
      </div>
    );
  }

  // Render dashboard based on user role
  switch (user?.role) {
    case UserRole.CLIENT:
      return <ClientDashboard />;

    case UserRole.WAREHOUSE_MANAGER:
      return <WarehouseManagerDashboard />;

    case UserRole.TENANT_ADMIN:
      return <TenantAdminDashboard />;

    case UserRole.FINANCIER:
      return <FinancierDashboard />;

    case UserRole.GLOBAL_ADMIN:
      return <GlobalAdminDashboard />;

    default:
      // Default to client dashboard if role is unknown
      return <ClientDashboard />;
  }
};

export default Dashboard;
