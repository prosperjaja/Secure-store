"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { TickCircle } from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { useLoan } from "./loan-context";
import { formatUnit } from "../request-withdrawal/fee-utils";

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(value);

export const Step5Success = () => {
  const router = useRouter();
  const { loans, financier, pledges, calculations, reset } = useLoan();

  const totals = useMemo(
    () =>
      pledges.reduce(
        (acc, { receipt }) => {
          const calc = calculations[receipt.id];
          if (calc) {
            acc.monthlyPayment += calc.monthlyPayment ?? 0;
            acc.totalInterest += calc.totalInterest ?? 0;
          }
          return acc;
        },
        { monthlyPayment: 0, totalInterest: 0 }
      ),
    [pledges, calculations]
  );

  const goDashboard = () => {
    reset();
    router.push("/dashboard");
  };

  const goReceipts = () => {
    reset();
    router.push("/receipt-management");
  };

  const loanByReceiptIndex = (idx: number) => loans[idx];

  return (
    <div className="flex items-center justify-center py-12">
      <div className="flex flex-col items-center gap-4 max-w-[640px] text-center w-full">
        <span className="relative flex items-center justify-center">
          <span className="absolute inline-flex h-20 w-20 rounded-full bg-[#ECFDF3]" />
          <span className="relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#D1FADF] ring-8 ring-[#ECFDF3]">
            <TickCircle size={32} color="#039855" variant="Bold" />
          </span>
        </span>

        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-[#101828]">
            {loans.length === 1
              ? "Loan application submitted"
              : `${loans.length} loan applications submitted`}
          </h2>
          <p className="text-sm text-[#667085]">
            {financier?.name ?? "Your financier"} will review{" "}
            {loans.length === 1 ? "your pledge" : "each pledge"} and get back to
            you
            {financier?.approvalTimeHours
              ? ` within ~${financier.approvalTimeHours} hours`
              : " shortly"}
            .
          </p>
        </div>

        {pledges.length > 0 && (
          <div className="w-full bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-col gap-3 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <span className="text-xs font-medium text-[#667085] uppercase tracking-wide">
                Applications
              </span>
              <span className="text-xs text-[#667085]">
                {loans.length}{" "}
                {loans.length === 1 ? "loan" : "loans"} created
              </span>
            </div>

            <div className="flex flex-col gap-3">
              {pledges.map(({ receipt, amount }, idx) => {
                const unit = formatUnit(receipt.unit);
                const loan = loanByReceiptIndex(idx);
                const calc = calculations[receipt.id];
                return (
                  <div
                    key={receipt.id}
                    className="border border-[#E5E7EB] rounded-lg p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-[#101828]">
                        {receipt.receiptNumber}
                      </span>
                      <span className="text-xs font-medium text-[#067647] bg-[#ECFDF3] border border-[#ABEFC6] rounded-full px-2 py-0.5">
                        {loan?.status ?? "PENDING"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#667085]">Application ID</span>
                      <span className="text-xs font-mono text-[#101828] break-all">
                        {loan?.id ?? "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#667085]">Pledge</span>
                      <span className="text-xs font-medium text-[#101828]">
                        {formatMoney(Number(amount))}
                        {unit ? ` ${unit}` : ""}
                      </span>
                    </div>
                    {calc && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#667085]">
                          Monthly payment
                        </span>
                        <span className="text-xs font-semibold text-[#101828]">
                          ₦ {formatMoney(calc.monthlyPayment)}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {loans.length > 1 && (
              <div className="flex flex-col gap-2 pt-3 border-t border-[#E5E7EB]">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#667085]">
                    Combined monthly payment
                  </span>
                  <span className="text-sm font-semibold text-[#101828]">
                    ₦ {formatMoney(totals.monthlyPayment)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#667085]">
                    Combined total interest
                  </span>
                  <span className="text-sm font-medium text-[#101828]">
                    ₦ {formatMoney(totals.totalInterest)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center gap-3 mt-2">
          <Button
            variant="outline"
            onClick={goReceipts}
            classNames={{ root: "!rounded-lg !border-[#D0D5DD] !px-4 !h-10" }}
          >
            View receipts
          </Button>
          <Button
            variant="primary"
            onClick={goDashboard}
            classNames={{
              root: "!rounded-lg !bg-[#4F46E5] hover:!bg-[#4338CA] !px-4 !h-10",
            }}
          >
            Back to dashboard
          </Button>
        </div>
      </div>
    </div>
  );
};
