"use client";

import { AnimatePresence, motion } from "framer-motion";

import { WithdrawalProvider, useWithdrawal } from "./withdrawal-context";
import { WithdrawalStepSidebar } from "./withdrawal-step-sidebar";
import { Step1SelectCommodity } from "./step1-select-commodity";
import { Step2WithdrawalSummary } from "./step2-withdrawal-summary";
import { Step3Payment } from "./step3-payment";
import { Step4Success } from "./step4-success";

const StepSwitch = () => {
  const { currentStep } = useWithdrawal();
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
        {currentStep === 1 && <Step1SelectCommodity />}
        {currentStep === 2 && <Step2WithdrawalSummary />}
        {currentStep === 3 && <Step3Payment />}
        {currentStep === 4 && <Step4Success />}
      </motion.div>
    </AnimatePresence>
  );
};

/** Drawer-hosted flow (warehouse manager, on behalf of a client). */
const DrawerLayout = () => {
  const { currentStep } = useWithdrawal();
  const isDone = currentStep === 4;
  return (
    <div className="flex min-h-full flex-col gap-6 bg-gray-50 px-4 py-6 sm:px-6">
      {/* pr-10 clears the drawer's close button. */}
      <header className="flex flex-col gap-1 pr-10">
        <span className="text-xs font-medium uppercase tracking-[0.08em] text-brand-700">
          On behalf of client
        </span>
        <h1 className="text-xl font-semibold tracking-tight text-gray-900">
          {isDone ? "Request submitted" : "Withdraw commodity"}
        </h1>
        <p className="text-sm text-gray-500">
          {isDone
            ? "Payment collected. The tenant admin reviews and approves next."
            : "File the request and confirm the payment collected at the desk."}
        </p>
      </header>
      <WithdrawalStepSidebar orientation="horizontal" />
      <StepSwitch />
    </div>
  );
};

/** Routed-page flow; the page supplies `Page` + `PageHeader` around it. */
const InlineLayout = () => (
  <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
    <div className="hidden lg:sticky lg:top-8 lg:block">
      <WithdrawalStepSidebar />
    </div>
    <div className="flex min-w-0 flex-col gap-6">
      <WithdrawalStepSidebar orientation="horizontal" className="lg:hidden" />
      <StepSwitch />
    </div>
  </div>
);

/**
 * The withdrawal wizard. Standalone on /request-withdrawal (inside the
 * route's Page), or inside the global drawer when a warehouse manager files
 * on a client's behalf (`onBehalfClientId`), where it supplies its own
 * header and padding and leaves scrolling to the drawer.
 */
export const RequestWithdrawalSetup = ({
  onBehalfClientId,
}: {
  onBehalfClientId?: string;
} = {}) => (
  <WithdrawalProvider onBehalfClientId={onBehalfClientId}>
    {onBehalfClientId ? <DrawerLayout /> : <InlineLayout />}
  </WithdrawalProvider>
);
