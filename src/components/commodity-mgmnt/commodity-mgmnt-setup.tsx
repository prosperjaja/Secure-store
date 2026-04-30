"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Filter, SearchNormal } from "iconsax-reactjs";
import { FaDownload } from "react-icons/fa6";

import { Button } from "../ui/mantine/button";
import { TextInput } from "../ui/mantine/TextInput";
import { CommoditySidebar } from "./commodity-sidebar";
import { CommodityCards } from "./commodity-cards";
import { CommodityMgmntTable } from "./commodity-mgmnt-table";
import { CommoditySummaryStats } from "./commodity-summary-stats";
import { useMyCommodities } from "../../hooks/commodities/use-my-commodities";
import { useCommodityReceipts } from "../../hooks/commodities/use-commodity-receipts";
import { ClientCommodity } from "../../api/types/commodities";
import { EmptyState } from "../shared/empty-state";
import { commodityRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";

export const CommodityMgmntSetup = () => {
  const router = useRouter();
  const { data: commodities, isLoading: commoditiesLoading } = useMyCommodities();

  const [view, setView] = useState<"cards" | "table">("cards");
  const [selectedCommodity, setSelectedCommodity] =
    useState<ClientCommodity | null>(null);
  const [search, setSearch] = useState("");
  const [exporting, setExporting] = useState(false);

  // Auto-select the first commodity the first time the list lands.
  useEffect(() => {
    if (!selectedCommodity && commodities && commodities.length > 0) {
      setSelectedCommodity(commodities[0]);
    }
  }, [commodities, selectedCommodity]);

  const {
    data: receipts,
    isLoading: receiptsLoading,
    isError: receiptsError,
  } = useCommodityReceipts(selectedCommodity?.id ?? null, {
    search: search || undefined,
  });

  const receiptItems = useMemo(() => receipts?.items ?? [], [receipts]);

  const handleExport = async () => {
    if (!selectedCommodity?.id) return;
    try {
      setExporting(true);
      const res = await commodityRoutes.export(selectedCommodity.id, {
        format: "xlsx",
      });
      const blob = new Blob([res.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${selectedCommodity.name.toLowerCase().replace(/\s+/g, "-")}-receipts.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      notifySuccess(
        `Exported ${selectedCommodity.name} receipts.`,
        "Export ready"
      );
    } catch (err) {
      notifyError(err, "Couldn't export data");
    } finally {
      setExporting(false);
    }
  };

  const fallbackUnit = selectedCommodity?.unit;

  return (
    <div className="flex h-full overflow-hidden bg-white">
      <CommoditySidebar
        selectedCommodityId={selectedCommodity?.id ?? null}
        onSelectCommodity={(commodity) => {
          setSelectedCommodity(commodity);
          setSearch("");
        }}
      />
      <div className="flex-1 flex flex-col overflow-auto">
        <header className="flex items-center justify-between p-6 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-3">
            <button
              className="p-2 hover:bg-[#F3F4F6] rounded-lg transition-colors cursor-pointer"
              onClick={() => router.back()}
            >
              <ArrowLeft size={20} color="#101828" />
            </button>
            <div className="flex flex-col">
              <h1 className="text-xl font-semibold text-[#101828]">
                Commodity Details
              </h1>
              <p className="text-sm text-[#667085]">
                View and manage your stored commodities
              </p>
            </div>
          </div>
          <Button
            variant="primary"
            leftSection={<FaDownload color="#fff" size={16} />}
            loading={exporting}
            disabled={!selectedCommodity?.id}
            onClick={handleExport}
            classNames={{
              root: "!bg-[#4F46E5] hover:!bg-[#4338CA] !rounded-lg",
            }}
          >
            Export Data
          </Button>
        </header>

        <div className="flex-1 flex flex-col gap-6 p-6 overflow-auto">
          {!selectedCommodity && !commoditiesLoading ? (
            <EmptyState
              title="Pick a commodity on the left"
              description="We need a commodity selection to show its stats and receipts."
            />
          ) : (
            <>
              <CommoditySummaryStats
                commodityId={selectedCommodity?.id ?? null}
                fallbackUnit={fallbackUnit}
              />

              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-[#101828]">
                  {selectedCommodity?.name ?? "Commodity"} Receipts
                </h2>
                <div className="flex items-center gap-3">
                  <TextInput
                    variant="default"
                    placeholder="Search receipts"
                    rightSection={<SearchNormal size={18} color="#667085" />}
                    value={search}
                    onChange={(e) => setSearch(e.currentTarget.value)}
                    classNames={{ input: "!h-10 !w-[280px] !text-sm" }}
                  />
                  <Button
                    variant="default"
                    size="sm"
                    classNames={{
                      root: "!rounded-lg !border-[#D0D5DD] !h-10",
                    }}
                  >
                    <Filter size={18} color="#344054" />
                    Filter
                  </Button>
                  <div className="flex items-center gap-1 bg-[#F3F4F6] rounded-lg p-1">
                    <button
                      onClick={() => setView("cards")}
                      className={`px-3 py-1.5 text-sm font-medium rounded transition-colors cursor-pointer ${
                        view === "cards"
                          ? "bg-white text-[#101828] shadow-sm"
                          : "text-[#667085]"
                      }`}
                    >
                      Cards
                    </button>
                    <button
                      onClick={() => setView("table")}
                      className={`px-3 py-1.5 text-sm font-medium rounded transition-colors cursor-pointer ${
                        view === "table"
                          ? "bg-white text-[#101828] shadow-sm"
                          : "text-[#667085]"
                      }`}
                    >
                      Table
                    </button>
                  </div>
                </div>
              </div>

              {view === "cards" ? (
                <CommodityCards
                  receipts={receiptItems}
                  isLoading={receiptsLoading}
                  isError={receiptsError}
                  search={search}
                  fallbackUnit={fallbackUnit}
                  fallbackCommodityName={selectedCommodity?.name}
                />
              ) : (
                <CommodityMgmntTable
                  receipts={receiptItems}
                  isLoading={receiptsLoading}
                  isError={receiptsError}
                  search={search}
                  fallbackUnit={fallbackUnit}
                  fallbackCommodityName={selectedCommodity?.name}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
