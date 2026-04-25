"use client";

import { LoanProvider, useLoan } from "./loan-context";
import { LoanStepSidebar } from "./loan-step-sidebar";
import { Step1ChooseFinancier } from "./step1-choose-financier";
import { Step2SelectReceipts } from "./step2-select-receipts";
import { Step3SpecifyAmounts } from "./step3-specify-amounts";
import { Step4ReviewConfirm } from "./step4-review-confirm";
import { Step5Success } from "./step5-success";

const StepSwitch = () => {
  const { currentStep } = useLoan();
  if (currentStep === 1) return <Step1ChooseFinancier />;
  if (currentStep === 2) return <Step2SelectReceipts />;
  if (currentStep === 3) return <Step3SpecifyAmounts />;
  if (currentStep === 4) return <Step4ReviewConfirm />;
  return <Step5Success />;
};

const StepHeader = () => {
  const { currentStep } = useLoan();
  if (currentStep === 5) {
    return (
      <div className="flex flex-col gap-2 p-6 border-b border-[#E5E7EB]">
        <h1 className="text-2xl font-bold text-[#101828]">Loan submitted</h1>
        <p className="text-sm text-[#667085]">
          Your pledge has been recorded — keep an eye on your dashboard.
        </p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2 p-6 border-b border-[#E5E7EB]">
      <h1 className="text-2xl font-bold text-[#101828]">
        Pledge your commodities
      </h1>
      <p className="text-sm text-[#667085]">
        Pledge your warehouse receipt and access quick financing from trusted
        partners.
      </p>
    </div>
  );
};

export const LoanSetup = () => {
  return (
    <LoanProvider>
      <div className="flex h-full overflow-hidden bg-white">
        <LoanStepSidebar />
        <div className="flex-1 flex flex-col overflow-auto">
          <StepHeader />
          <div className="flex-1 overflow-auto p-6">
            <StepSwitch />
          </div>
        </div>
      </div>
    </LoanProvider>
  );
};
