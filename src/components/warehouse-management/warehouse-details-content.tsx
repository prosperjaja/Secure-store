"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { ArrowRight2, Refresh, Warning2 } from "iconsax-reactjs";

import { useDrawerContext } from "../providers/drawer-provider";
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

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

export function WarehouseDetailsPageContent({ id }: Props) {
  const router = useRouter();
  const { openDrawer, closeDrawer } = useDrawerContext();

  const warehouse = useAdminWarehouse(id);

  const handleEdit = () => {
    if (!warehouse.data) return;
    openDrawer({
      component: (
        <AddWarehouseForm
          initialWarehouse={warehouse.data}
          onClose={closeDrawer}
          onUpdated={() => closeDrawer()}
        />
      ),
      size: "55%",
    });
  };

  return (
    <div className="relative flex-1 flex flex-col overflow-auto">
      {/* Decorative backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.3]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(15,23,42,0.06) 1px, transparent 0)",
            backgroundSize: "22px 22px",
          }}
        />
        <div className="absolute -top-40 -right-32 w-[480px] h-[480px] rounded-full bg-gradient-to-br from-[#7a4cff]/12 via-[#7a4cff]/6 to-transparent blur-3xl" />
        <div className="absolute -bottom-40 -left-32 w-[480px] h-[480px] rounded-full bg-gradient-to-tr from-[#3850d9]/12 via-[#3850d9]/6 to-transparent blur-3xl" />
      </div>

      <div className="relative z-10 flex flex-col gap-6 p-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() => router.push("/warehouse-management")}
            className="text-[#667085] cursor-pointer hover:text-[#101828] transition-colors"
          >
            Warehouses
          </button>
          <ArrowRight2 size={16} color="#667085" />
          <span className="text-[#101828] font-medium">Warehouse details</span>
        </div>

        {warehouse.isError ? (
          <div className="rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-3 flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white text-[#B42318]">
              <Warning2 size={16} color="currentColor" variant="Bold" />
            </span>
            <div className="flex-1 flex flex-col">
              <span className="text-sm font-semibold text-[#B42318]">
                Couldn&apos;t load this warehouse
              </span>
              <span className="text-xs text-[#B42318]/80">
                It may have been removed, or the request failed. Try again or
                head back to the list.
              </span>
            </div>
            <button
              type="button"
              onClick={() => warehouse.refetch()}
              disabled={warehouse.isFetching}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#B42318] bg-white ring-1 ring-inset ring-[#FECDCA] hover:bg-[#FEF3F2] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              <Refresh
                size={12}
                color="currentColor"
                className={warehouse.isFetching ? "animate-spin" : undefined}
              />
              Retry
            </button>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease }}
          >
            <WarehouseDetailsHeader
              warehouse={warehouse.data}
              isLoading={warehouse.isLoading}
              onEdit={handleEdit}
            />
          </motion.div>
        )}

        <motion.div
          initial="hidden"
          animate="show"
          variants={{
            hidden: {},
            show: {
              transition: { staggerChildren: 0.08, delayChildren: 0.05 },
            },
          }}
          className="flex flex-col gap-6"
        >
          <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
            <WarehousePortfolioCards
              summary={warehouse.data?.summary}
              isLoading={warehouse.isLoading}
            />
          </motion.div>

          <motion.div variants={fadeUp} transition={{ duration: 0.45, ease }}>
            <WarehouseCredentialsPanel warehouse={warehouse.data} />
          </motion.div>

          {/* Two-column layout — sidebar with managers + commodities, main with receipts */}
          <motion.div
            variants={fadeUp}
            transition={{ duration: 0.45, ease }}
            className="grid grid-cols-1 lg:grid-cols-[minmax(340px,360px)_1fr] gap-6"
          >
            <div className="flex flex-col gap-4">
              <WarehouseManagersPanel warehouseId={id} />
              <WarehouseCommoditiesPanel
                warehouse={warehouse.data}
                isLoading={warehouse.isLoading}
              />
            </div>

            <WarehouseReceiptsTable warehouseId={id} />
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
