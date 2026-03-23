"use client";

import clsx from "clsx";

interface LienStepSidebarProps {
  currentStep: number;
  operationType?: "place" | "release";
}

export const LienStepSidebar = ({ currentStep, operationType = "place" }: LienStepSidebarProps) => {
  const steps = [
    { number: 1, title: "Select operation type" },
    { number: 2, title: operationType === "release" ? "Release Lien" : "Place Lien" },
    { number: 3, title: "2FA" },
    { number: 4, title: "Awaiting Approval" },
  ];
  return (
    <aside className="w-[200px] bg-white border-r border-[#E5E7EB] flex flex-col py-6 px-4 gap-0">
      {steps.map((step, index) => (
        <div key={step.number} className="flex items-start gap-3">
          <div className="flex flex-col items-center">
            <span
              className={clsx(
                "w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0",
                {
                  "bg-[#4F46E5] text-white": currentStep >= step.number,
                  "bg-[#F3F4F6] text-[#667085]": currentStep < step.number,
                }
              )}
            >
              {step.number}
            </span>
            {index < steps.length - 1 && (
              <span
                className={clsx("w-0.5 h-10", {
                  "bg-[#4F46E5]": currentStep > step.number,
                  "bg-[#E5E7EB]": currentStep <= step.number,
                })}
              />
            )}
          </div>
          <p
            className={clsx("text-xs font-medium pt-2", {
              "text-[#4F46E5]": currentStep === step.number,
              "text-[#101828]": currentStep > step.number,
              "text-[#667085]": currentStep < step.number,
            })}
          >
            {step.title}
          </p>
        </div>
      ))}
    </aside>
  );
};
