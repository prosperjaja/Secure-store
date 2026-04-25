"use client";

import { Skeleton } from "@mantine/core";
import { RiBankLine } from "react-icons/ri";
import clsx from "clsx";

import { Button } from "../ui/mantine/button";
import { useFinanciers } from "../../hooks/loans/use-financiers";
import { useLoan } from "./loan-context";
import { EmptyState } from "../shared/empty-state";

const ACCENTS = [
  { bg: "#DBE4F9", color: "#0F49D8" },
  { bg: "#FFE5B8", color: "#FFA011" },
  { bg: "#ECDDFF", color: "#9747FF" },
  { bg: "#D1FADF", color: "#039855" },
  { bg: "#FEE4E2", color: "#D92D20" },
];

export const Step1ChooseFinancier = () => {
  const { data, isLoading, isError } = useFinanciers();
  const { financier, setFinancier, next } = useLoan();

  const financiers = data ?? [];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} height={200} radius="md" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyState
        tone="error"
        title="Couldn't load financiers"
        description="Something went wrong while fetching available lenders."
      />
    );
  }

  if (financiers.length === 0) {
    return (
      <EmptyState
        title="No financiers available"
        description="Lenders will show up here once they are onboarded to the platform."
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold text-[#101828]">
            Choose Your Financier
          </h2>
          <p className="text-sm text-[#667085]">
            Pick a lender to see their terms and pledge a receipt against.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {financiers.map((f, idx) => {
          const accent = ACCENTS[idx % ACCENTS.length];
          const isSelected = financier?.id === f.id;

          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFinancier(f)}
              className={clsx(
                "text-left border-2 rounded-xl p-5 flex flex-col gap-4 transition-all cursor-pointer hover:shadow-md",
                isSelected
                  ? "border-[#4F46E5] bg-[#F5F5FF]"
                  : "border-[#E5E7EB] bg-white"
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className="size-12 rounded-full flex items-center justify-center"
                    style={{
                      background: f.logoColor ?? accent.bg,
                      color: accent.color,
                    }}
                  >
                    <RiBankLine size={24} />
                  </span>
                  <span className="flex flex-col">
                    <h3 className="text-base font-semibold text-[#101828]">
                      {f.name}
                    </h3>
                  </span>
                </div>
                <input
                  type="radio"
                  checked={isSelected}
                  onChange={() => setFinancier(f)}
                  className="size-4 text-[#4F46E5] cursor-pointer"
                />
              </div>

              <div className="flex flex-col gap-2 pt-3 border-t border-[#E5E7EB]">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#667085]">Interest rate</span>
                  <span className="text-xs font-medium text-[#101828]">
                    {f.interestRate}% p.a
                  </span>
                </div>
                {(f.tenureMinMonths || f.tenureMaxMonths) && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#667085]">Tenure</span>
                    <span className="text-xs font-medium text-[#101828]">
                      {f.tenureMinMonths ?? "?"} – {f.tenureMaxMonths ?? "?"}{" "}
                      months
                    </span>
                  </div>
                )}
                {typeof f.approvalTimeHours === "number" && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#667085]">Approval</span>
                    <span className="text-xs font-medium text-[#101828]">
                      {f.approvalTimeHours} hours
                    </span>
                  </div>
                )}
                {typeof f.maxLtv === "number" && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#667085]">Max LTV</span>
                    <span className="text-xs font-medium text-[#101828]">
                      {(f.maxLtv * 100).toFixed(0)}%
                    </span>
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-end">
        <Button
          variant="primary"
          disabled={!financier}
          onClick={() => next()}
          classNames={{
            root: "!rounded-lg !bg-[#4F46E5] hover:!bg-[#4338CA] !px-6 !text-white",
          }}
        >
          Continue
        </Button>
      </div>
    </div>
  );
};
