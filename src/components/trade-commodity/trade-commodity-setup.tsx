"use client";

import clsx from "clsx";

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

const StepRail = () => {
  const { currentStep, goToStep } = useTrade();

  return (
    <div className="flex flex-col gap-1">
      {STEPS.map((step, index) => {
        const isActive = currentStep === step.number;
        const isCompleted = currentStep > step.number;
        const isUpcoming = currentStep < step.number;
        return (
          <div key={step.number}>
            <button
              type="button"
              onClick={() => {
                if (isCompleted) goToStep(step.number);
              }}
              className={clsx(
                "w-full flex items-start gap-3 p-3 rounded-lg transition-colors text-left",
                isActive && "bg-[#F5F3FF]",
                isCompleted && "bg-white hover:bg-[#F9FAFB] cursor-pointer",
                isUpcoming && "bg-white opacity-50 cursor-not-allowed"
              )}
            >
              <div
                className={clsx(
                  "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                  isActive && "bg-[#4F46E5] text-white",
                  isCompleted && "bg-[#12B76A] text-white",
                  isUpcoming && "bg-[#F2F4F7] text-[#667085]"
                )}
              >
                {isCompleted ? (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path
                      d="M13.3332 4L5.99984 11.3333L2.6665 8"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <span className="text-sm font-semibold">{step.number}</span>
                )}
              </div>
              <div className="flex-1">
                <h3
                  className={clsx(
                    "text-sm font-medium",
                    isActive ? "text-[#4F46E5]" : "text-[#344054]"
                  )}
                >
                  {step.title}
                </h3>
                <p className="text-xs text-[#667085] mt-0.5">
                  {step.description}
                </p>
              </div>
            </button>
            {index < STEPS.length - 1 && (
              <div className="ml-7 h-6 border-l-2 border-[#E5E7EB]" />
            )}
          </div>
        );
      })}
    </div>
  );
};

const StepSwitch = () => {
  const { currentStep } = useTrade();
  if (currentStep === 1) return <Step1SelectMarketplace />;
  if (currentStep === 2) return <Step2SelectReceipt />;
  if (currentStep === 3) return <Step3SetTradeDetails />;
  if (currentStep === 4) return <Step4ReviewConfirm />;
  return <Step5Success />;
};

export const TradeCommoditySetup = () => {
  return (
    <TradeProvider>
      <div className="flex h-full overflow-hidden bg-white">
        <aside className="w-72 flex-shrink-0 border-r border-[#E5E7EB] p-4 overflow-auto">
          <div className="flex flex-col gap-2 mb-6">
            <h2 className="text-xl font-semibold text-[#101828]">
              Trade your commodity
            </h2>
            <p className="text-sm text-[#667085]">
              List your warehouse receipts on the exchange to sell your
              commodities.
            </p>
          </div>
          <StepRail />
        </aside>

        <div className="flex-1 flex flex-col overflow-auto">
          <div className="flex-1 overflow-auto p-6 flex flex-col gap-8">
            <StepSwitch />
            <MarketplaceListings />
          </div>
        </div>
      </div>
    </TradeProvider>
  );
};
