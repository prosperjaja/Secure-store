"use client";

import { Add } from "iconsax-reactjs";

import { OverviewCards } from "./overview-cards";
import { CommodityMovementChart } from "./commodity-movement-chart";
import { WRPStatusOverview } from "./wrp-status-overview";
import { WarehouseCapacity } from "./warehouse-capacity";
import { RegisteredClients } from "./registered-clients";
import { RecentActivities } from "./recent-activities";
import { StorageDistribution } from "./storage-distribution";
import { RegisterClientForm } from "./register-client-form";
import { Button } from "../ui/mantine/button";
import { Page, PageHeader } from "../ui/page";
import { useDrawerContext } from "../providers/drawer-provider";
import { useAuth } from "../../contexts/auth-context";
import { useWmDashboard } from "../../hooks/wm/use-wm-dashboard";
import { formatGreeting } from "../../lib/greeting";
import { SecureAccountCard } from "../shared/secure-account-card";
import { DispatchQueueCard } from "./dispatch-queue-card";

export const WarehouseManagerDashboard = () => {
  const { openDrawer } = useDrawerContext();
  const { data, isLoading } = useWmDashboard();
  const { user } = useAuth();
  const greeting = formatGreeting(user?.firstName);

  const handleAddClient = () => {
    openDrawer({
      withCloseButton: true,
      title: "Register a client",
      component: <RegisterClientForm />,
      size: "xl",
    });
  };

  return (
    <Page>
      <PageHeader
        eyebrow="Warehouse desk"
        title={greeting}
        description="Clients, storage and commodity movement across your warehouses."
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={handleAddClient}
            leftSection={<Add size={16} color="#fff" />}
          >
            Add client
          </Button>
        }
      />

      <DispatchQueueCard />

      <SecureAccountCard />

      <OverviewCards cards={data?.cards} loading={isLoading} />

      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <CommodityMovementChart />
        </div>
        <div className="min-w-0">
          <WRPStatusOverview
            data={data?.receiptStatusOverview}
            loading={isLoading}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
        <StorageDistribution
          data={data?.storageDistribution}
          loading={isLoading}
        />
        <WarehouseCapacity
          data={data?.warehouseCapacityUtilization}
          loading={isLoading}
        />
        <RecentActivities data={data?.recentActivities} loading={isLoading} />
      </div>

      <RegisteredClients onAddClient={handleAddClient} />
    </Page>
  );
};
