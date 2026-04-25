"use client";

import { useRef } from "react";
import { InfoCircle, Printer } from "iconsax-reactjs";
import { Button } from "../ui/mantine/button";
import { useWithdrawal } from "./withdrawal-context";
import { useCreateWithdrawal } from "../../hooks/withdrawals/use-create-withdrawal";
import { formatCurrency, formatUnit, toFeeLines } from "./fee-utils";

const formatDate = (value: string | Date | null | undefined) => {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
};

export const Step2WithdrawalSummary = () => {
  const {
    form,
    prefill,
    selectedReceipt,
    calculation,
    setWithdrawal,
    next,
    back,
    goToStep,
  } = useWithdrawal();

  const create = useCreateWithdrawal();
  const printRef = useRef<HTMLDivElement>(null);

  // Defensive routing — if a user reloads directly onto step 2 we'll have
  // no prefill/calculation and must send them back to step 1 to re-enter.
  if (!prefill || !calculation || form.quantity === "" || !form.plannedDate) {
    return (
      <div className="flex flex-col gap-4 max-w-[720px]">
        <p className="text-sm text-[#667085]">
          Your session has expired. Please start the withdrawal again.
        </p>
        <div>
          <Button
            variant="primary"
            onClick={() => goToStep(1)}
            classNames={{
              root: "!rounded-lg !bg-[#4F46E5] hover:!bg-[#4338CA] !px-6",
            }}
          >
            Start over
          </Button>
        </div>
      </div>
    );
  }

  const details = prefill.receiptDetails;
  const unitLabel = formatUnit(selectedReceipt?.unit);
  const lines = toFeeLines(calculation.breakdown);
  const total = calculation.totalFee;

  const handlePrint = () => {
    if (!printRef.current) return;
    const windowPrint = window.open("", "_blank", "width=900,height=1200");
    if (!windowPrint) return;
    windowPrint.document.write(`
      <html>
        <head>
          <title>Withdrawal summary — ${details.receiptNumber}</title>
          <style>
            body { font-family: system-ui, sans-serif; padding: 24px; color: #101828; }
            h1, h2, h3 { margin: 0 0 8px 0; }
            .muted { color: #667085; font-size: 12px; }
            .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; }
            .total { font-weight: 600; font-size: 16px; padding-top: 12px; }
            .section { margin-top: 16px; }
          </style>
        </head>
        <body>${printRef.current.innerHTML}</body>
      </html>
    `);
    windowPrint.document.close();
    windowPrint.focus();
    windowPrint.print();
    windowPrint.close();
  };

  const handleContinue = async () => {
    const record = await create.mutateAsync({
      receiptId: form.receiptId!,
      quantity: Number(form.quantity),
      reason: form.reason.trim(),
      plannedDate: form.plannedDate!,
    });
    setWithdrawal(record);
    next();
  };

  return (
    <div className="flex flex-col gap-6 max-w-[860px]">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold text-[#101828]">
            Withdrawal summary
          </h2>
          <p className="text-sm text-[#667085]">
            Confirm your details before proceeding to payment
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={handlePrint}
            leftSection={<Printer size={16} color="#344054" />}
            classNames={{
              root: "!rounded-lg !border-[#D0D5DD] !px-4 !h-10",
            }}
          >
            Print summary
          </Button>
        </div>
      </div>

      <div ref={printRef} className="flex flex-col gap-6">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
            <h3 className="text-sm font-semibold text-[#101828]">
              Receipt ID: {details.receiptNumber}
            </h3>
          </div>

          <div className="flex flex-col gap-3">
            <h4 className="text-xs font-medium text-[#667085] section">
              Commodity information
            </h4>
            <div className="grid grid-cols-3 gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-[#667085] muted">TYPE</span>
                <span className="text-sm font-medium text-[#101828]">
                  {details.commodity}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-[#667085] muted">QUANTITY</span>
                <span className="text-sm font-medium text-[#101828]">
                  {form.quantity}
                  {unitLabel ? ` ${unitLabel}` : ""}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-[#667085] muted">QUALITY</span>
                <span className="text-sm font-medium text-[#101828]">
                  {details.grade ?? "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 pt-3 border-t border-[#E5E7EB]">
            <h4 className="text-xs font-medium text-[#667085] section">
              Storage information
            </h4>
            <div className="grid grid-cols-3 gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-[#667085] muted">
                  WAREHOUSE LOCATION
                </span>
                <span className="text-sm font-medium text-[#101828]">
                  {details.warehouseLocation ?? "—"}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-[#667085] muted">
                  DATE DEPOSITED
                </span>
                <span className="text-sm font-medium text-[#101828]">
                  {formatDate(details.dateOfDeposit)}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-[#667085] muted">
                  EXPIRY DATE
                </span>
                <span className="text-sm font-medium text-[#101828]">
                  {formatDate(details.expiryDate)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 pt-3 border-t border-[#E5E7EB]">
            <h4 className="text-xs font-medium text-[#667085] section">
              Planned withdrawal
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-[#667085] muted">
                  PLANNED DATE
                </span>
                <span className="text-sm font-medium text-[#101828]">
                  {formatDate(form.plannedDate)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-3 border-t border-[#E5E7EB]">
            <h4 className="text-xs font-medium text-[#667085] section">
              Reason for withdrawal
            </h4>
            <p className="text-sm text-[#101828]">{form.reason}</p>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#667085]">Description</span>
            <span className="text-sm text-[#667085]">Amount (NGN)</span>
          </div>
          {lines.length === 0 ? (
            <p className="text-sm text-[#667085]">
              No breakdown was returned — the total below reflects the full fee.
            </p>
          ) : (
            lines.map((line, idx) => (
              <div
                key={`${line.label}-${idx}`}
                className="flex items-center justify-between py-3 border-b border-[#E5E7EB] row last:border-0"
              >
                <span className="text-sm text-[#101828]">{line.label}</span>
                <span className="text-sm font-medium text-[#101828]">
                  {formatCurrency(line.amount)}
                </span>
              </div>
            ))
          )}
          <div className="flex items-center justify-between pt-3 total">
            <span className="text-base font-semibold text-[#101828]">
              Total
            </span>
            <span className="text-base font-semibold text-[#101828]">
              {formatCurrency(total)}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-[#FEF6EE] border border-[#FDB022] rounded-lg p-4 flex items-start gap-3">
        <InfoCircle size={20} color="#FDB022" className="mt-0.5 flex-shrink-0" />
        <div className="flex flex-col gap-1">
          <h4 className="text-sm font-semibold text-[#B54708]">
            Storage fees keep accruing
          </h4>
          <p className="text-xs text-[#93370D]">
            Fees continue to accrue if withdrawal is not completed within 48 hours
            of approval.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={back}
          disabled={create.isPending}
          classNames={{ root: "!rounded-lg !border-[#D0D5DD] !px-6" }}
        >
          Back
        </Button>
        <Button
          variant="primary"
          loading={create.isPending}
          onClick={handleContinue}
          classNames={{
            root: "!rounded-lg !bg-[#4F46E5] hover:!bg-[#4338CA] !px-6",
          }}
        >
          Continue to payment
        </Button>
      </div>
    </div>
  );
};
