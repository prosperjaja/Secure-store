"use client";

import { useState } from "react";
import { LienStepSidebar } from "./lien-step-sidebar";
import { Step1SelectOperation, OperationType } from "./step1-select-operation";
import { Step2PlaceLien } from "./step2-place-lien";
import { Step3TwoFactor } from "./step3-two-factor";
import { Step4AwaitingApproval } from "./step4-awaiting-approval";

export const LienOperations = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [operationType, setOperationType] = useState<OperationType>("place");
  const receiptId = "WHR-2024-00523";

  const handleStep1Next = (type: OperationType) => {
    setOperationType(type);
    setCurrentStep(2);
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(1, prev - 1));
  };

  return (
    <div className="flex h-full overflow-hidden bg-white">
      <LienStepSidebar currentStep={currentStep} operationType={operationType} />

      <div className="flex-1 flex flex-col overflow-auto p-6">
        {currentStep === 1 && (
          <Step1SelectOperation
            onNext={handleStep1Next}
            selectedType={operationType}
          />
        )}

        {currentStep === 2 && (
          <Step2PlaceLien
            onNext={() => setCurrentStep(3)}
            onBack={handleBack}
            receiptId={receiptId}
          />
        )}

        {currentStep === 3 && (
          <Step3TwoFactor
            onNext={() => setCurrentStep(4)}
            onBack={handleBack}
          />
        )}

        {currentStep === 4 && (
          <Step4AwaitingApproval receiptId={receiptId} />
        )}
      </div>
    </div>
  );
};
