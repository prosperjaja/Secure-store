"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Bank, TickCircle } from "iconsax-reactjs";

import { LoanProvider, useLoan } from "./loan-context";
import { LoanStepSidebar } from "./loan-step-sidebar";
import { Step1ChooseFinancier } from "./step1-choose-financier";
import { Step2SelectReceipts } from "./step2-select-receipts";
import { Step3SpecifyAmounts } from "./step3-specify-amounts";
import { Step4ReviewConfirm } from "./step4-review-confirm";
import { Step5Success } from "./step5-success";

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const StepSwitch = () => {
  const { currentStep } = useLoan();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={currentStep}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.3, ease }}
        className="h-full"
      >
        {currentStep === 1 && <Step1ChooseFinancier />}
        {currentStep === 2 && <Step2SelectReceipts />}
        {currentStep === 3 && <Step3SpecifyAmounts />}
        {currentStep === 4 && <Step4ReviewConfirm />}
        {currentStep === 5 && <Step5Success />}
      </motion.div>
    </AnimatePresence>
  );
};

const StepHero = () => {
  const { currentStep } = useLoan();
  const isDone = currentStep === 5;

  return (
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
        <div className="flex items-start gap-3">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
            {isDone ? (
              <TickCircle size={20} color="#fff" variant="Bold" />
            ) : (
              <Bank size={20} color="#fff" variant="Bold" />
            )}
          </span>
          <div className="flex flex-col gap-1">
            <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95">
              {isDone ? "Submitted" : `Step ${currentStep} of 4`}
            </span>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">
              {isDone ? "Loan submitted" : "Pledge your commodities"}
            </h1>
            <p className="text-xs text-white/75 max-w-md">
              {isDone
                ? "Your pledge has been recorded — keep an eye on your dashboard."
                : "Pledge your warehouse receipt and access quick financing from trusted partners."}
            </p>
          </div>
        </div>
      </div>
    </motion.section>
  );
};

export const LoanSetup = ({
  onBehalfClientId,
}: {
  onBehalfClientId?: string;
} = {}) => {
  return (
    <LoanProvider onBehalfClientId={onBehalfClientId}>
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
          <div className="absolute -top-40 right-0 w-[460px] h-[460px] rounded-full bg-gradient-to-br from-[#7a4cff]/12 via-[#7a4cff]/6 to-transparent blur-3xl" />
          <div className="absolute -bottom-40 left-1/3 w-[480px] h-[480px] rounded-full bg-gradient-to-tr from-[#3850d9]/12 via-[#3850d9]/6 to-transparent blur-3xl" />
        </div>

        <LoanStepSidebar />
        <div className="relative flex-1 flex flex-col overflow-auto z-10">
          <StepHero />
          <div className="flex-1 overflow-auto p-6">
            <StepSwitch />
          </div>
        </div>
      </div>
    </LoanProvider>
  );
};
