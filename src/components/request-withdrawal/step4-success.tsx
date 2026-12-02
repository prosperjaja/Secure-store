"use client";

import { useRouter } from "next/navigation";
import { TickCircle, ArrowRight } from "iconsax-reactjs";
import { useWithdrawal } from "./withdrawal-context";
import { Button } from "../ui/mantine/button";
import { formatCurrency, formatUnit } from "./fee-utils";
import { StepFooter } from "./wizard-ui";
import { StatusBadge } from "../ui/status-badge";
import { semantic } from "../ui/tokens";
import { formatQty } from "../../lib/format";
import { useDrawerContext } from "../providers/drawer-provider";

const Row = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-center justify-between gap-4 border-b border-gray-100 py-3 last:border-0">
    <dt className="text-sm text-gray-500">{label}</dt>
    <dd className="min-w-0 text-right text-sm font-medium text-gray-900">
      {value}
    </dd>
  </div>
);

export const Step4Success = () => {
  const router = useRouter();
  const {
    withdrawal,
    calculation,
    prefill,
    selectedReceipt,
    form,
    reset,
    onBehalfClientId,
  } = useWithdrawal();
  const isOnBehalf = Boolean(onBehalfClientId);
  // `closeDrawer` is a no-op when the flow is rendered on the standalone
  // /request-withdrawal route — the drawer state simply isn't open. Calling
  // it unconditionally lets the WM flow (which is always drawer-hosted)
  // dismiss cleanly without prop-drilling an onClose callback.
  const { closeDrawer } = useDrawerContext();

  const goHome = () => {
    reset();
    closeDrawer();
    router.push("/dashboard");
  };

  const goReceipts = () => {
    reset();
    closeDrawer();
    // On-behalf flows belong to the WM's client view, not the client's own
    // receipt page (which the WM role can't use).
    router.push(
      isOnBehalf ? `/clients/${onBehalfClientId}` : "/receipt-management"
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-3 rounded-xl border border-gray-200 bg-white px-5 py-8 text-center shadow-xs">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-success-50">
          <TickCircle size={28} color={semantic.success[700]} variant="Bold" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold tracking-tight text-gray-900">
            {isOnBehalf ? "Payment collected" : "Withdrawal request submitted"}
          </h2>
          <p className="mx-auto max-w-md text-sm text-gray-500">
            {isOnBehalf
              ? "The payment you collected at the desk is logged. The tenant admin reviews and approves the withdrawal next."
              : "Your payment confirmation is recorded. The withdrawal is reviewed for approval next."}
          </p>
        </div>

        {withdrawal && (
          <dl className="mt-2 flex w-full max-w-md flex-col text-left">
            <Row
              label="Reference"
              value={
                // The request's own code (W-…), never the internal id.
                <span className="break-all font-mono text-xs tabular-nums select-all">
                  {withdrawal.reference ?? "—"}
                </span>
              }
            />
            <Row
              label="Commodity"
              value={
                prefill?.receiptDetails?.commodity ??
                selectedReceipt?.commodity ??
                "—"
              }
            />
            <Row
              label="Quantity"
              value={
                <span className="tabular-nums">
                  {formatQty(form.quantity)}
                  {selectedReceipt?.unit
                    ? ` ${formatUnit(selectedReceipt.unit)}`
                    : ""}
                </span>
              }
            />
            <Row
              label={isOnBehalf ? "Collected" : "Total paid"}
              value={
                <span className="tabular-nums">
                  ₦{formatCurrency(calculation?.totalFee ?? 0)}
                </span>
              }
            />
            <Row
              label="Status"
              value={
                // Paid and waiting for the tenant admin, whoever filed it.
                <StatusBadge
                  status={withdrawal.status ?? "PAID_PENDING_APPROVAL"}
                />
              }
            />
          </dl>
        )}
      </div>

      <StepFooter
        back={
          <Button variant="default" size="md" onClick={goReceipts}>
            {isOnBehalf ? "Back to client" : "View receipts"}
          </Button>
        }
        primary={
          <Button
            variant="primary"
            size="md"
            onClick={goHome}
            rightSection={<ArrowRight size={16} color="#fff" />}
          >
            Back to dashboard
          </Button>
        }
      />
    </div>
  );
};
