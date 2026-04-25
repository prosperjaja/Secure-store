"use client";

import { WithdrawalProvider, useWithdrawal } from "./withdrawal-context";
import { WithdrawalStepSidebar } from "./withdrawal-step-sidebar";
import { Step1SelectCommodity } from "./step1-select-commodity";
import { Step2WithdrawalSummary } from "./step2-withdrawal-summary";
import { Step3Payment } from "./step3-payment";
import { Step4Success } from "./step4-success";

const StepSwitch = () => {
  const { currentStep } = useWithdrawal();
  if (currentStep === 1) return <Step1SelectCommodity />;
  if (currentStep === 2) return <Step2WithdrawalSummary />;
  if (currentStep === 3) return <Step3Payment />;
  return <Step4Success />;
};

const StepHeader = () => {
  const { currentStep } = useWithdrawal();
  if (currentStep === 4) {
    return (
      <div className="flex flex-col gap-2 p-6 border-b border-[#E5E7EB]">
        <h1 className="text-2xl font-bold text-[#101828]">Withdrawal complete</h1>
        <p className="text-sm text-[#667085]">
          Thanks! We&apos;ve processed your payment confirmation.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 p-6 border-b border-[#E5E7EB]">
      <h1 className="text-2xl font-bold text-[#101828]">
        Withdraw your commodities
      </h1>
      <p className="text-sm text-[#667085]">
        Enter details to request a withdrawal. Fees will be calculated
        automatically.
      </p>
    </div>
  );
};

export const RequestWithdrawalSetup = () => {
  return (
    <WithdrawalProvider>
      <div className="flex h-full overflow-hidden bg-white">
        <WithdrawalStepSidebar />
        <div className="flex-1 flex flex-col overflow-auto">
          <StepHeader />
          <div className="flex-1 overflow-auto p-6">
            <StepSwitch />
          </div>
        </div>
      </div>
    </WithdrawalProvider>
  );
};
