"use client";

import { StepRail } from "./step-rail";
import { useWithdrawal } from "./withdrawal-context";

/**
 * The Payment step (3) stays in both flows. For the WM on-behalf flow it
 * means "collect payment at the warehouse desk" (cash / transfer the WM
 * verifies) rather than the client paying online. Either way it ends with
 * the same /withdrawals/:id/confirm-payment call, landing the row at
 * PAID_PENDING_APPROVAL.
 */
const buildSteps = (isOnBehalf: boolean) => [
  { title: "Select commodity", subtitle: "Receipt, quantity and date" },
  { title: "Review summary", subtitle: "Details and estimated fees" },
  isOnBehalf
    ? { title: "Collect payment", subtitle: "Confirm receipt at the desk" }
    : { title: "Payment", subtitle: "Transfer and confirm" },
  { title: "Done", subtitle: "Confirmation" },
];

export const WithdrawalStepSidebar = ({
  orientation = "vertical",
  className,
}: {
  orientation?: "vertical" | "horizontal";
  className?: string;
}) => {
  const { currentStep, onBehalfClientId } = useWithdrawal();
  return (
    <StepRail
      steps={buildSteps(Boolean(onBehalfClientId))}
      current={currentStep}
      orientation={orientation}
      className={className}
    />
  );
};
