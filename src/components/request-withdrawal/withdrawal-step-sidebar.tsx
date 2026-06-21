"use client";

import clsx from "clsx";
import { motion } from "framer-motion";
import { TickCircle } from "iconsax-reactjs";
import { useWithdrawal } from "./withdrawal-context";

/**
 * The Payment step (internalStep === 3) stays in both flows — for the WM
 * on-behalf flow it represents "collect payment at the warehouse desk"
 * (cash / transfer the WM verifies) rather than the client paying online.
 * Either way it ends with the same /withdrawals/:id/confirm-payment call,
 * landing the row at PAID_PENDING_APPROVAL.
 */
const buildSteps = (isOnBehalf: boolean) =>
  [
    {
      internalStep: 1,
      title: "Select commodity",
      subtitle: "Choose commodity to withdraw",
    },
    {
      internalStep: 2,
      title: "Withdrawal summary",
      subtitle: "Review withdrawal details",
    },
    {
      internalStep: 3,
      title: isOnBehalf ? "Collect payment" : "Payment",
      subtitle: isOnBehalf
        ? "Confirm receipt at the desk"
        : "Complete payment",
    },
    { internalStep: 4, title: "Done", subtitle: "Confirmation" },
  ] as const;

export const WithdrawalStepSidebar = () => {
  const { currentStep, onBehalfClientId } = useWithdrawal();
  const isOnBehalf = Boolean(onBehalfClientId);
  const steps = buildSteps(isOnBehalf);

  return (
    <aside className="relative w-[280px] bg-gradient-to-b from-white via-[#FAFAFC] to-[#F4F3FF]/30 border-r border-gray-100 flex flex-col p-6 gap-6 z-10">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-bold tracking-tight text-[#101828]">
          Withdrawal request
        </h2>
        <p className="text-xs text-[#667085] leading-relaxed">
          {isOnBehalf
            ? "Four steps to file this request on the client's behalf."
            : "Four steps from receipt to release."}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        {steps.map((step, index) => {
          const isActive = currentStep === step.internalStep;
          const isDone = currentStep > step.internalStep;
          const isPending = currentStep < step.internalStep;
          const lineDone = currentStep > step.internalStep;
          const displayNumber = index + 1;

          return (
            <div key={step.internalStep} className="flex flex-col gap-0.5">
              <div
                className={clsx(
                  "relative flex items-start gap-3 px-2 py-2 rounded-xl transition-all",
                  isActive &&
                    "bg-white border border-[#E0DDFF] shadow-[0_2px_10px_-4px_rgba(56,80,217,0.18)]"
                )}
              >
                <span
                  className={clsx(
                    "relative w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all flex-shrink-0",
                    isActive &&
                      "bg-gradient-to-br from-[#3850d9] to-[#7a4cff] text-white shadow-[0_6px_16px_-6px_rgba(74,58,255,0.5)]",
                    isDone &&
                      "bg-gradient-to-br from-[#12B76A] to-[#3CCB7F] text-white shadow-[0_6px_16px_-8px_rgba(18,183,106,0.45)]",
                    isPending && "bg-gray-100 text-[#98A2B3]"
                  )}
                >
                  {isActive && (
                    <motion.span
                      aria-hidden
                      className="absolute inset-0 rounded-full ring-4 ring-[#7a4cff]/15"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{
                        duration: 0.4,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    />
                  )}
                  {isDone ? (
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
                    <span className="relative">{displayNumber}</span>
                  )}
                </span>
                <div className="flex flex-col gap-0.5 pt-1.5">
                  <p
                    className={clsx(
                      "text-sm font-semibold tracking-tight transition-colors",
                      isActive && "text-[#101828]",
                      isDone && "text-[#101828]",
                      isPending && "text-[#667085]"
                    )}
                  >
                    {step.title}
                  </p>
                  <p
                    className={clsx(
                      "text-[11px] leading-relaxed transition-colors",
                      isActive ? "text-[#475467]" : "text-[#98A2B3]"
                    )}
                  >
                    {step.subtitle}
                  </p>
                </div>
              </div>
              {index < steps.length - 1 && (
                <div className="flex items-center pl-6 pr-2 h-5">
                  <span className="relative w-0.5 h-full rounded-full bg-gray-200 overflow-hidden">
                    <motion.span
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: lineDone ? 1 : 0 }}
                      transition={{
                        duration: 0.4,
                        ease: [0.22, 1, 0.36, 1],
                      }}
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
    </aside>
  );
};
