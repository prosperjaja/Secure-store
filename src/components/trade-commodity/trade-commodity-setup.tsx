"use client";

import clsx from "clsx";
import { motion, AnimatePresence } from "framer-motion";
import { TickCircle } from "iconsax-reactjs";

import { TradeProvider, useTrade } from "./trade-context";
import { Step1SelectMarketplace } from "./step1-select-marketplace";
import { Step2SelectReceipt } from "./step2-select-receipt";
import { Step3SetTradeDetails } from "./step3-set-trade-details";
import { Step4ReviewConfirm } from "./step4-review-confirm";
import { Step5Success } from "./step5-success";
import { MarketplaceListings } from "./marketplace-listings";

const STEPS = [
  {
    number: 1,
    title: "Select marketplace",
    description: "Choose your preferred exchange",
  },
  {
    number: 2,
    title: "Select receipt",
    description: "Pick a receipt to list",
  },
  {
    number: 3,
    title: "Set trade details",
    description: "Set the asking price",
  },
  {
    number: 4,
    title: "Review & confirm",
    description: "Push to the exchange",
  },
  {
    number: 5,
    title: "Done",
    description: "Listing live",
  },
] as const;

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const StepRail = () => {
  const { currentStep, goToStep } = useTrade();

  return (
    <div className="flex flex-col gap-1.5">
      {STEPS.map((step, index) => {
        const isActive = currentStep === step.number;
        const isCompleted = currentStep > step.number;
        const isUpcoming = currentStep < step.number;
        const lineDone = currentStep > step.number;

        return (
          <div key={step.number} className="flex flex-col gap-0.5">
            <button
              type="button"
              onClick={() => {
                if (isCompleted) goToStep(step.number);
              }}
              disabled={isUpcoming}
              className={clsx(
                "relative w-full flex items-start gap-3 px-2 py-2 rounded-xl transition-all text-left",
                isActive &&
                  "bg-white border border-[#E0DDFF] shadow-[0_2px_10px_-4px_rgba(56,80,217,0.18)]",
                isCompleted &&
                  "hover:bg-white hover:border hover:border-gray-100 cursor-pointer",
                isUpcoming && "opacity-60 cursor-not-allowed"
              )}
            >
              <span
                className={clsx(
                  "relative w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all flex-shrink-0",
                  isActive &&
                    "bg-gradient-to-br from-[#3850d9] to-[#7a4cff] text-white shadow-[0_6px_16px_-6px_rgba(74,58,255,0.5)]",
                  isCompleted &&
                    "bg-gradient-to-br from-[#12B76A] to-[#3CCB7F] text-white shadow-[0_6px_16px_-8px_rgba(18,183,106,0.45)]",
                  isUpcoming && "bg-gray-100 text-[#98A2B3]"
                )}
              >
                {isActive && (
                  <motion.span
                    aria-hidden
                    className="absolute inset-0 rounded-full ring-4 ring-[#7a4cff]/15"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4, ease }}
                  />
                )}
                {isCompleted ? (
                  <motion.span
                    key="check"
                    initial={{ scale: 0, rotate: -90 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 300,
                      damping: 20,
                    }}
                    className="relative inline-flex"
                  >
                    <TickCircle size={20} color="#fff" variant="Bold" />
                  </motion.span>
                ) : (
                  <span className="relative">{step.number}</span>
                )}
              </span>
              <div className="flex flex-col gap-0.5 pt-1.5 flex-1 min-w-0">
                <h3
                  className={clsx(
                    "text-sm font-semibold tracking-tight transition-colors",
                    isActive && "text-[#101828]",
                    isCompleted && "text-[#101828]",
                    isUpcoming && "text-[#667085]"
                  )}
                >
                  {step.title}
                </h3>
                <p
                  className={clsx(
                    "text-[11px] leading-relaxed transition-colors",
                    isActive ? "text-[#475467]" : "text-[#98A2B3]"
                  )}
                >
                  {step.description}
                </p>
              </div>
            </button>
            {index < STEPS.length - 1 && (
              <div className="flex items-center pl-6 pr-2 h-5">
                <span className="relative w-0.5 h-full rounded-full bg-gray-200 overflow-hidden">
                  <motion.span
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: lineDone ? 1 : 0 }}
                    transition={{ duration: 0.4, ease }}
                    style={{ originY: 0 }}
                    className="absolute inset-0 bg-gradient-to-b from-[#3850d9] to-[#7a4cff] rounded-full"
                  />
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const StepSwitch = () => {
  const { currentStep } = useTrade();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={currentStep}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.3, ease }}
      >
        {currentStep === 1 && <Step1SelectMarketplace />}
        {currentStep === 2 && <Step2SelectReceipt />}
        {currentStep === 3 && <Step3SetTradeDetails />}
        {currentStep === 4 && <Step4ReviewConfirm />}
        {currentStep === 5 && <Step5Success />}
      </motion.div>
    </AnimatePresence>
  );
};

export const TradeCommoditySetup = () => {
  return (
    <TradeProvider>
      <div className="flex h-full overflow-hidden">
        <aside className="relative w-[280px] flex-shrink-0 bg-gradient-to-b from-white via-[#FAFAFC] to-[#F4F3FF]/30 border-r border-gray-100 flex flex-col gap-6 p-5 overflow-auto z-10">
          <div className="flex flex-col gap-1">
            <h2 className="text-sm font-bold tracking-tight text-[#101828]">
              Trade flow
            </h2>
            <p className="text-xs text-[#667085] leading-relaxed">
              Five steps from receipt to exchange listing.
            </p>
          </div>
          <StepRail />
        </aside>

        <div className="flex-1 flex flex-col overflow-auto">
          <div className="flex-1 overflow-auto p-6 flex flex-col gap-6">
            <StepSwitch />
            <MarketplaceListings />
          </div>
        </div>
      </div>
    </TradeProvider>
  );
};
