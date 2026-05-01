"use client";

import clsx from "clsx";
import { InfoCircle } from "iconsax-reactjs";
import { motion } from "framer-motion";

import { Button } from "../ui/mantine/button";
import { DEFAULT_MARKETPLACE, useTrade } from "./trade-context";

const MARKETPLACES = [DEFAULT_MARKETPLACE];

const Field = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex flex-col gap-0.5">
    <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
      {label}
    </span>
    <span className="text-sm font-semibold text-[#101828]">{value}</span>
  </div>
);

export const Step1SelectMarketplace = () => {
  const { marketplace, setMarketplace, next } = useTrade();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold tracking-tight text-[#101828]">
          Select Marketplace for trade
        </h2>
        <p className="text-sm text-[#667085]">
          Listings are routed to the exchange below. Future releases will let
          you compare exchanges side by side.
        </p>
      </div>

      <motion.div
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.05 } },
        }}
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {MARKETPLACES.map((m) => {
          const isSelected = marketplace?.id === m.id;
          return (
            <motion.button
              key={m.id}
              type="button"
              onClick={() => setMarketplace(m)}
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
              <span
                aria-hidden
                className={clsx(
                  "pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] transition-opacity",
                  isSelected ? "opacity-100" : "opacity-0"
                )}
              />

              <div className="flex items-start gap-3">
                <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-[#DC2626] to-[#B91C1C] flex-shrink-0 ring-1 ring-inset ring-white/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_4px_12px_-4px_rgba(220,38,38,0.4)]">
                  <span className="text-white text-base font-bold">E</span>
                </span>
                <div className="flex-1">
                  <h3 className="text-base font-bold tracking-tight text-[#101828] mb-0.5">
                    {m.name}
                  </h3>
                  <p className="text-sm text-[#475467] mb-3">{m.description}</p>

                  <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                    <Field label="Trading fee" value={m.tradingFee} />
                    <Field label="Settlement" value={m.settlementTime} />
                    <Field label="Minimum listing" value={m.minimumListing} />
                    <Field label="Payment" value={m.paymentMethod} />
                  </div>
                </div>

                <span
                  className={clsx(
                    "relative w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors",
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
            </motion.button>
          );
        })}
      </motion.div>

      <div className="relative overflow-hidden bg-gradient-to-br from-[#EFF8FF] via-white to-[#F0F7FF] border border-[#B2DDFF]/60 rounded-2xl p-4 flex items-start gap-3">
        <div className="pointer-events-none absolute -top-8 -right-8 w-32 h-32 rounded-full bg-[#175CD3]/10 blur-3xl" />
        <span className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#B2DDFF] flex-shrink-0 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <InfoCircle size={16} color="#175CD3" variant="Bold" />
        </span>
        <p className="relative text-sm text-[#175CD3] leading-relaxed">
          Once your listing goes live, the warehouse receipt is locked under a
          temporary lien until the trade is settled or cancelled.
        </p>
      </div>

      <div className="flex items-center justify-end">
        <Button
          variant="primary"
          disabled={!marketplace}
          onClick={() => next()}
          classNames={{
            root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !h-11 !px-6 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0 disabled:!opacity-50 disabled:!shadow-none",
          }}
        >
          Continue
        </Button>
      </div>
    </div>
  );
};
