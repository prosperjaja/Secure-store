"use client";

import { useMemo, useState } from "react";
import { Skeleton, Checkbox } from "@mantine/core";
import clsx from "clsx";

import { Button } from "../ui/mantine/button";
import { usePledgeableReceipts } from "../../hooks/loans/use-pledgeable-receipts";
import { useLoan } from "./loan-context";
import { EmptyState } from "../shared/empty-state";
import { formatUnit } from "../request-withdrawal/fee-utils";
import { PledgeableReceipt } from "../../api/types/loans";

const ALL_TAB = "__all__";

export const Step2SelectReceipts = () => {
  const { pledges, toggleReceipt, next, back } = useLoan();

  const { data, isLoading, isError } = usePledgeableReceipts();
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
          <h2 className="text-lg font-semibold text-[#101828]">
            Select Receipts to Pledge
          </h2>
          <p className="text-sm text-[#667085]">
            Choose one or more warehouse receipts to use as collateral.
          </p>
        </div>
        {pledges.length > 0 && (
          <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#F4F3FF] text-[#4F46E5]">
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
            <div className="flex items-center gap-2 border-b border-[#E5E7EB] overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab(ALL_TAB)}
                className={clsx(
                  "px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
                  activeTab === ALL_TAB
                    ? "border-[#4F46E5] text-[#4F46E5]"
                    : "border-transparent text-[#667085] hover:text-[#101828]"
                )}
              >
                All ({receipts.length})
              </button>
              {commodities.map((c) => {
                const count = receipts.filter((r) => r.commodity === c).length;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setActiveTab(c)}
                    className={clsx(
                      "px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
                      activeTab === c
                        ? "border-[#4F46E5] text-[#4F46E5]"
                        : "border-transparent text-[#667085] hover:text-[#101828]"
                    )}
                  >
                    {c} ({count})
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((r) => {
              const selected = isSelected(r);
              const unit = formatUnit(r.unit);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => toggleReceipt(r)}
                  className={clsx(
                    "text-left border-2 rounded-xl p-5 flex flex-col gap-3 transition-all cursor-pointer hover:shadow-md",
                    selected
                      ? "border-[#4F46E5] bg-[#F5F5FF]"
                      : "border-[#E5E7EB] bg-white"
                  )}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-semibold text-[#101828]">
                        Receipt ID: {r.receiptNumber}
                      </span>
                      <span className="w-fit px-2.5 py-1 rounded-full text-xs font-medium bg-[#ECFDF3] text-[#12B76A]">
                        Eligible
                      </span>
                    </div>
                    <Checkbox
                      checked={selected}
                      onChange={() => toggleReceipt(r)}
                      onClick={(e) => e.stopPropagation()}
                      size="sm"
                      classNames={{ input: "cursor-pointer" }}
                    />
                  </div>

                  <div className="flex flex-col gap-2 pt-3 border-t border-dashed border-[#E5E7EB]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#667085]">Commodity</span>
                      <span className="text-xs font-medium text-[#101828]">
                        {r.commodity ?? "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#667085]">
                        Available quantity
                      </span>
                      <span className="text-xs font-medium text-[#101828]">
                        {r.availableQuantity.toLocaleString()}
                        {unit ? ` ${unit}` : ""}
                      </span>
                    </div>
                    {r.grade && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#667085]">Grade</span>
                        <span className="text-xs font-medium text-[#101828]">
                          {r.grade}
                        </span>
                      </div>
                    )}
                    {r.warehouse && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#667085]">Warehouse</span>
                        <span className="text-xs font-medium text-[#101828]">
                          {r.warehouse}
                        </span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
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
            root: "!rounded-lg !bg-[#4F46E5] hover:!bg-[#4338CA] !px-6",
          }}
        >
          Continue
        </Button>
      </div>
    </div>
  );
};
