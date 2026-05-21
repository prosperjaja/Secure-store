"use client";

import { Skeleton } from "@mantine/core";
import { RiBankLine } from "react-icons/ri";
import clsx from "clsx";
import { motion } from "framer-motion";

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

const Field = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-center justify-between">
    <span className="text-xs text-[#667085]">{label}</span>
    <span className="text-xs font-semibold text-[#101828] tabular-nums">
      {value}
    </span>
  </div>
);

export const Step1ChooseFinancier = () => {
  const { financier, setFinancier, next, onBehalfClientId } = useLoan();
  const { data, isLoading, isError } = useFinanciers(onBehalfClientId);

  const financiers = data ?? [];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} height={220} radius="md" />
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
          <h2 className="text-lg font-semibold tracking-tight text-[#101828]">
            Choose Your Financier
          </h2>
          <p className="text-sm text-[#667085]">
            Pick a lender to see their terms and pledge a receipt against.
          </p>
        </div>
      </div>

      <motion.div
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.05 } },
        }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {financiers.map((f, idx) => {
          const accent = ACCENTS[idx % ACCENTS.length];
          const isSelected = financier?.id === f.id;

          return (
            <motion.button
              key={f.id}
              type="button"
              onClick={() => setFinancier(f)}
              variants={{
                hidden: { opacity: 0, y: 8 },
                show: { opacity: 1, y: 0 },
              }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -3 }}
              className={clsx(
                "relative text-left rounded-2xl p-5 flex flex-col gap-4 transition-all cursor-pointer overflow-hidden",
                isSelected
                  ? "bg-gradient-to-br from-[#F4F3FF] via-white to-[#EEF2FF] border border-[#3850d9] shadow-[0_18px_40px_-18px_rgba(56,80,217,0.45)]"
                  : "bg-white border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] hover:shadow-[0_18px_40px_-18px_rgba(16,24,40,0.18)]"
              )}
            >
              {/* Top accent stripe */}
              <span
                aria-hidden
                className={clsx(
                  "pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] transition-opacity",
                  isSelected ? "opacity-100" : "opacity-0"
                )}
              />

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className="size-12 rounded-2xl flex items-center justify-center ring-1 ring-inset ring-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]"
                    style={{
                      background: f.logoColor ?? accent.bg,
                      color: accent.color,
                    }}
                  >
                    <RiBankLine size={22} />
                  </span>
                  <span className="flex flex-col">
                    <h3 className="text-base font-bold tracking-tight text-[#101828]">
                      {f.name}
                    </h3>
                    <span className="text-xs font-medium text-[#667085]">
                      Trusted partner
                    </span>
                  </span>
                </div>
                <span
                  className={clsx(
                    "relative w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors",
                    isSelected
                      ? "border-[#3850d9] bg-[#3850d9]"
                      : "border-gray-300 bg-white"
                  )}
                  aria-hidden
                >
                  {isSelected && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 24,
                      }}
                      className="w-2 h-2 rounded-full bg-white"
                    />
                  )}
                </span>
              </div>

              <div className="flex flex-col gap-2 pt-3 border-t border-dashed border-gray-200">
                <Field
                  label="Interest rate"
                  value={`${f.interestRate}% p.a`}
                />
                {(f.tenureMinMonths || f.tenureMaxMonths) && (
                  <Field
                    label="Tenure"
                    value={`${f.tenureMinMonths ?? "?"} – ${
                      f.tenureMaxMonths ?? "?"
                    } months`}
                  />
                )}
                {typeof f.approvalTimeHours === "number" && (
                  <Field
                    label="Approval"
                    value={`${f.approvalTimeHours} hours`}
                  />
                )}
                {typeof f.maxLtv === "number" && (
                  <Field
                    label="Max LTV"
                    value={`${(f.maxLtv * 100).toFixed(0)}%`}
                  />
                )}
              </div>
            </motion.button>
          );
        })}
      </motion.div>

      <div className="flex items-center justify-end">
        <Button
          variant="primary"
          disabled={!financier}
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
