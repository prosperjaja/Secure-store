"use client";

import { AnimatePresence, motion } from "framer-motion";

import { TradeProvider, TradeStep, useTrade } from "./trade-context";
import { Step1SelectReceipt } from "./step1-select-receipt";
import { Step2ReviewConfirm } from "./step2-review-confirm";
import { Step3Success } from "./step3-success";
import { MarketplaceListings } from "./marketplace-listings";
import { StepRail } from "../request-withdrawal/step-rail";
import { LISTING_DAYS } from "./trade-helpers";

const STEPS = [
  { title: "Receipt and price", subtitle: "Pick a receipt, set a price" },
  { title: "Review and confirm", subtitle: "Place the listing" },
  { title: "Listed", subtitle: "Live on the marketplace" },
];

const Rail = ({
  orientation,
  className,
}: {
  orientation?: "vertical" | "horizontal";
  className?: string;
}) => {
  const { currentStep, goToStep } = useTrade();
  return (
    <StepRail
      steps={STEPS}
      current={currentStep}
      orientation={orientation}
      className={className}
      // Once it's listed there's nothing to go back to; "List another
      // receipt" starts over.
      onStepClick={
        currentStep === 3 ? undefined : (n) => goToStep(n as TradeStep)
      }
    />
  );
};

const StepSwitch = () => {
  const { currentStep } = useTrade();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={currentStep}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="min-w-0"
      >
        {currentStep === 1 && <Step1SelectReceipt />}
        {currentStep === 2 && <Step2ReviewConfirm />}
        {currentStep === 3 && <Step3Success />}
      </motion.div>
    </AnimatePresence>
  );
};

const Marketplace = () => {
  const { trade, onBehalfClientId } = useTrade();
  return (
    <MarketplaceListings
      onBehalfClientId={onBehalfClientId}
      highlightId={trade?.id}
    />
  );
};

/**
 * List a receipt for trade, plus the open marketplace. Standalone on
 * /trade-commodity (inside the route's Page), or inside the global drawer
 * when a warehouse manager lists on a client's behalf (`onBehalfClientId`),
 * where it supplies its own header and padding.
 */
export const TradeCommoditySetup = ({
  onBehalfClientId,
}: {
  onBehalfClientId?: string;
} = {}) => (
  <TradeProvider onBehalfClientId={onBehalfClientId}>
    {onBehalfClientId ? (
      // shrink-0: the drawer body is a fixed-height flex column; without it
      // this box stops at the viewport and the content scrolls past its
      // background.
      <div className="flex min-h-full shrink-0 flex-col gap-6 bg-gray-50 px-4 py-6 sm:px-6">
        {/* pr-10 clears the drawer's close button. */}
        <header className="flex flex-col gap-1 pr-10">
          <span className="text-xs font-medium uppercase tracking-[0.08em] text-brand-700">
            On behalf of client
          </span>
          <h1 className="text-xl font-semibold tracking-tight text-gray-900">
            List commodity for trade
          </h1>
          <p className="text-sm text-gray-500">
            The client&apos;s whole receipt goes on sale at the price you set.
            It&apos;s held until it sells, the client delists it, or the
            listing ends after {LISTING_DAYS} days.
          </p>
        </header>
        <Rail orientation="horizontal" />
        <StepSwitch />
        <Marketplace />
      </div>
    ) : (
      <div className="flex flex-col gap-8">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <div className="hidden lg:sticky lg:top-8 lg:block">
            <Rail />
          </div>
          <div className="flex min-w-0 max-w-3xl flex-col gap-6">
            <Rail orientation="horizontal" className="lg:hidden" />
            <StepSwitch />
          </div>
        </div>
        <Marketplace />
      </div>
    )}
  </TradeProvider>
);
