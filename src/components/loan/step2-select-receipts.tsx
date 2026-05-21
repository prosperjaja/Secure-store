"use client";

import { useMemo, useState } from "react";
import { Skeleton, Checkbox } from "@mantine/core";
import clsx from "clsx";
import { motion } from "framer-motion";
import { ReceiptItem } from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { usePledgeableReceipts } from "../../hooks/loans/use-pledgeable-receipts";
import { useLoan } from "./loan-context";
import { EmptyState } from "../shared/empty-state";
import { formatUnit } from "../request-withdrawal/fee-utils";
import { PledgeableReceipt } from "../../api/types/loans";

const ALL_TAB = "__all__";

const Field = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-center justify-between">
    <span className="text-xs text-[#667085]">{label}</span>
    <span className="text-xs font-semibold text-[#101828]">{value}</span>
  </div>
);

export const Step2SelectReceipts = () => {
  const { pledges, toggleReceipt, next, back, onBehalfClientId } = useLoan();

  const { data, isLoading, isError } = usePledgeableReceipts(
    undefined,
    onBehalfClientId
  );
  const receipts = useMemo(() => data ?? [], [data]);

  const commodities = useMemo(() => {
    const unique = new Set<string>();
    receipts.forEach((r) => {
      if (r.commodity) unique.add(r.commodity);
    });
    return Array.from(unique);
  }, [receipts]);

  const [activeTab, setActiveTab] = useState<string>(ALL_TAB);

  const filtered = useMemo(() => {
    if (activeTab === ALL_TAB) return receipts;
    return receipts.filter((r) => r.commodity === activeTab);
  }, [receipts, activeTab]);

  const isSelected = (r: PledgeableReceipt) =>
    pledges.some((p) => p.receipt.id === r.id);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton height={40} width="60%" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} height={220} radius="md" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyState
        tone="error"
        title="Couldn't load pledgeable receipts"
        description="Something went wrong while fetching your receipts."
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold tracking-tight text-[#101828]">
            Select Receipts to Pledge
          </h2>
          <p className="text-sm text-[#667085]">
            Choose one or more warehouse receipts to use as collateral.
          </p>
        </div>
        {pledges.length > 0 && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-br from-[#F4F3FF] to-[#EEF2FF] text-[#3850d9] ring-1 ring-inset ring-[#E0DDFF]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#3850d9]" />
            {pledges.length} selected
          </span>
        )}
      </div>

      {receipts.length === 0 ? (
        <EmptyState
          title="No pledgeable receipts"
          description="Only active receipts with an available balance can be pledged. New deposits will show up here automatically."
        />
      ) : (
        <>
          {commodities.length > 0 && (
            <div className="flex items-center gap-1 bg-white/70 backdrop-blur border border-gray-200/70 rounded-xl p-1 shadow-[0_1px_2px_rgba(16,24,40,0.04)] w-fit overflow-x-auto">
              {[
                { value: ALL_TAB, label: "All", count: receipts.length },
                ...commodities.map((c) => ({
                  value: c,
                  label: c,
                  count: receipts.filter((r) => r.commodity === c).length,
                })),
              ].map((tab) => {
                const active = activeTab === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setActiveTab(tab.value)}
                    className={clsx(
                      "relative px-3.5 py-1.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap inline-flex items-center gap-2",
                      active
                        ? "text-white"
                        : "text-[#667085] hover:text-[#344054]"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="loan-step2-tab-pill"
                        className="absolute inset-0 rounded-lg bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 32,
                        }}
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                    <span
                      className={clsx(
                        "relative z-10 inline-flex items-center justify-center min-w-[20px] h-[18px] px-1.5 text-[10px] font-bold rounded-full tabular-nums",
                        active
                          ? "bg-white/25 text-white border border-white/30"
                          : "bg-gray-100 text-[#475467] border border-gray-200/60"
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <motion.div
            initial="hidden"
            animate="show"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.04 } },
            }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {filtered.map((r) => {
              const selected = isSelected(r);
              const unit = formatUnit(r.unit);
              return (
                <motion.button
                  key={r.id}
                  type="button"
                  onClick={() => toggleReceipt(r)}
                  variants={{
                    hidden: { opacity: 0, y: 8 },
                    show: { opacity: 1, y: 0 },
                  }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -3 }}
                  className={clsx(
                    "relative text-left rounded-2xl p-5 flex flex-col gap-3 transition-all cursor-pointer overflow-hidden",
                    selected
                      ? "bg-gradient-to-br from-[#F4F3FF] via-white to-[#EEF2FF] border border-[#3850d9] shadow-[0_18px_40px_-18px_rgba(56,80,217,0.45)]"
                      : "bg-white border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] hover:shadow-[0_18px_40px_-18px_rgba(16,24,40,0.18)]"
                  )}
                >
                  <span
                    aria-hidden
                    className={clsx(
                      "pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] transition-opacity",
                      selected ? "opacity-100" : "opacity-0"
                    )}
                  />

                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#EEF2FF] to-[#F4F3FF] ring-1 ring-inset ring-[#E0DDFF]">
                        <ReceiptItem size={18} color="#3850d9" variant="Bold" />
                      </span>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
                          Receipt ID
                        </span>
                        <span className="text-sm font-bold text-[#101828] tracking-tight">
                          {r.receiptNumber}
                        </span>
                      </div>
                    </div>
                    <Checkbox
                      checked={selected}
                      onChange={() => toggleReceipt(r)}
                      onClick={(e) => e.stopPropagation()}
                      size="sm"
                      classNames={{ input: "cursor-pointer" }}
                    />
                  </div>

                  <span className="inline-flex w-fit items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-[#ECFDF3] text-[#067647] ring-1 ring-inset ring-[#067647]/15">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#12B76A]" />
                    Eligible
                  </span>

                  <div className="flex flex-col gap-2 pt-3 border-t border-dashed border-gray-200">
                    <Field label="Commodity" value={r.commodity ?? "—"} />
                    <Field
                      label="Available quantity"
                      value={
                        <span className="tabular-nums">
                          {r.availableQuantity.toLocaleString()}
                          {unit ? ` ${unit}` : ""}
                        </span>
                      }
                    />
                    {r.grade && <Field label="Grade" value={r.grade} />}
                    {r.warehouse && (
                      <Field label="Warehouse" value={r.warehouse} />
                    )}
                  </div>
                </motion.button>
              );
            })}
          </motion.div>
        </>
      )}

      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={back}
          classNames={{ root: "!rounded-lg !border-[#D0D5DD] !px-6" }}
        >
          Back
        </Button>
        <Button
          variant="primary"
          disabled={pledges.length === 0}
          onClick={() => next()}
          classNames={{
            root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !px-6 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0 disabled:!opacity-50 disabled:!shadow-none",
          }}
        >
          Continue
        </Button>
      </div>
    </div>
  );
};
