"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Filter, SearchNormal } from "iconsax-reactjs";
import { FaDownload } from "react-icons/fa6";
import { motion } from "framer-motion";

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

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
    <div className="relative flex h-full overflow-hidden">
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
        <div className="absolute -top-32 right-0 w-[420px] h-[420px] rounded-full bg-gradient-to-br from-[#7a4cff]/12 via-[#7a4cff]/6 to-transparent blur-3xl" />
        <div className="absolute -bottom-40 left-1/3 w-[480px] h-[480px] rounded-full bg-gradient-to-tr from-[#3850d9]/12 via-[#3850d9]/6 to-transparent blur-3xl" />
      </div>

      <CommoditySidebar
        selectedCommodityId={selectedCommodity?.id ?? null}
        onSelectCommodity={(commodity) => {
          setSelectedCommodity(commodity);
          setSearch("");
        }}
      />

      <div className="relative flex-1 flex flex-col overflow-auto z-10">
        {/* Compact hero strip */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease }}
          className="relative overflow-hidden m-6 mb-0 rounded-2xl p-5 text-white shadow-[0_14px_38px_-18px_rgba(40,30,160,0.45)]"
          style={{
            backgroundImage:
              "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
          }}
        >
          <div className="pointer-events-none absolute -top-20 -right-12 w-56 h-56 rounded-full bg-[#7a4cff]/30 blur-3xl" />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />

          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => router.back()}
                aria-label="Go back"
                className="p-2 rounded-xl bg-white/10 border border-white/15 backdrop-blur hover:bg-white/20 transition-colors cursor-pointer"
              >
                <ArrowLeft size={18} color="#fff" />
              </button>
              <div className="flex flex-col">
                <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95 mb-1.5">
                  Commodity vault
                </span>
                <h1 className="text-xl md:text-2xl font-bold tracking-tight">
                  Commodity Details
                </h1>
                <p className="text-xs text-white/75">
                  Inspect every receipt and movement against your stored commodities.
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              leftSection={<FaDownload color="#3850d9" size={14} />}
              loading={exporting}
              disabled={!selectedCommodity?.id}
              onClick={handleExport}
              classNames={{
                root: "!bg-white hover:!bg-white/95 !rounded-lg !shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)] disabled:!opacity-60",
                label: "!text-[#3850d9] !font-semibold",
              }}
            >
              Export Data
            </Button>
          </div>
        </motion.section>

        <div className="flex-1 flex flex-col gap-6 p-6 overflow-auto">
          {!selectedCommodity && !commoditiesLoading ? (
            <EmptyState
              title="Pick a commodity on the left"
              description="We need a commodity selection to show its stats and receipts."
            />
          ) : (
            <motion.div
              initial="hidden"
              animate="show"
              variants={{
                hidden: {},
                show: { transition: { staggerChildren: 0.08 } },
              }}
              className="flex flex-col gap-6"
            >
              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 10 },
                  show: { opacity: 1, y: 0 },
                }}
                transition={{ duration: 0.45, ease }}
              >
                <CommoditySummaryStats
                  commodityId={selectedCommodity?.id ?? null}
                  fallbackUnit={fallbackUnit}
                />
              </motion.div>

              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 10 },
                  show: { opacity: 1, y: 0 },
                }}
                transition={{ duration: 0.45, ease }}
                className="flex items-center justify-between"
              >
                <h2 className="text-lg font-semibold tracking-tight text-[#101828]">
                  <span className="bg-gradient-to-r from-[#3850d9] to-[#7a4cff] bg-clip-text text-transparent">
                    {selectedCommodity?.name ?? "Commodity"}
                  </span>{" "}
                  Receipts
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
                      root: "!rounded-lg !border-[#D0D5DD] !h-10 hover:!bg-gray-50 transition-colors",
                    }}
                  >
                    <Filter size={18} color="#344054" />
                    Filter
                  </Button>
                  <div className="flex items-center gap-1 bg-white/70 backdrop-blur border border-gray-200/70 rounded-lg p-1 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                    {(["cards", "table"] as const).map((v) => {
                      const active = view === v;
                      return (
                        <button
                          key={v}
                          onClick={() => setView(v)}
                          className={`relative px-3 py-1.5 text-sm font-semibold rounded transition-colors cursor-pointer ${
                            active ? "text-white" : "text-[#667085] hover:text-[#344054]"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="commodity-view-pill"
                              className="absolute inset-0 rounded bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
                              transition={{
                                type: "spring",
                                stiffness: 400,
                                damping: 32,
                              }}
                            />
                          )}
                          <span className="relative z-10 capitalize">{v}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>

              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 10 },
                  show: { opacity: 1, y: 0 },
                }}
                transition={{ duration: 0.45, ease }}
              >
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
              </motion.div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};
