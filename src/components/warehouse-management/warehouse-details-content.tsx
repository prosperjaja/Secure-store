"use client";


import { useDrawerContext } from "../providers/drawer-provider";
import { EmptyState } from "../shared/empty-state";
import { Page } from "../ui/page";
import { useAdminWarehouse } from "../../hooks/admin-warehouses/use-admin-warehouse";

import { AddWarehouseForm } from "./add-warehouse/add-warehouse-form";
import { WarehouseCommoditiesPanel } from "./warehouse-commodities-panel";
import { WarehouseCredentialsPanel } from "./warehouse-credentials-panel";
import { WarehouseDetailsHeader } from "./warehouse-details-header";
import { WarehouseManagersPanel } from "./warehouse-managers-panel";
import { WarehousePortfolioCards } from "./warehouse-portfolio-cards";
import { WarehouseReceiptsTable } from "./warehouse-receipts-table";

type Props = {
  id: string;
};

export function WarehouseDetailsPageContent({ id }: Props) {
  const { openDrawer, closeDrawer } = useDrawerContext();

  const warehouse = useAdminWarehouse(id);

  const handleEdit = () => {
    if (!warehouse.data) return;
    openDrawer({
      title: "Edit warehouse",
      component: (
        <AddWarehouseForm
          initialWarehouse={warehouse.data}
          onClose={closeDrawer}
          onUpdated={() => closeDrawer()}
        />
      ),
      size: "lg",
    });
  };

  return (
    <Page>
      {warehouse.isError ? (
        <div className="rounded-xl border border-gray-200 bg-white shadow-xs">
          <EmptyState
            tone="error"
            title="Couldn't load this warehouse"
            description="It may have been removed, or the request failed. Try again or go back to the list."
            action={
              <button
                type="button"
                onClick={() => warehouse.refetch()}
                disabled={warehouse.isFetching}
                className="text-sm font-medium text-brand-700 hover:underline disabled:opacity-50"
              >
                Try again
              </button>
            }
          />
        </div>
      ) : (
        <WarehouseDetailsHeader
          warehouse={warehouse.data}
          isLoading={warehouse.isLoading}
          onEdit={handleEdit}
        />
      )}

      <WarehousePortfolioCards
        summary={warehouse.data?.summary}
        isLoading={warehouse.isLoading}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <WarehouseManagersPanel warehouseId={id} />
        <WarehouseCommoditiesPanel
          warehouse={warehouse.data}
          isLoading={warehouse.isLoading}
        />
      </div>

      <WarehouseReceiptsTable warehouseId={id} />

      <WarehouseCredentialsPanel warehouse={warehouse.data} />
    </Page>
  );
}
