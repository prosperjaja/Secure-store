"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { RiBankLine } from "react-icons/ri";
import { InfoCircle } from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { useLoan } from "./loan-context";
import { loanRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { formatUnit } from "../request-withdrawal/fee-utils";
import { EmptyState } from "../shared/empty-state";
import { LoanRecord } from "../../api/types/loans";
import { DASHBOARD_SUMMARY_KEY } from "../../hooks/dashboard/use-dashboard-summary";
import { RECEIPT_STATS_KEY } from "../../hooks/receipts/use-receipt-stats";

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(value);

export const Step4ReviewConfirm = () => {
  const {
    financier,
    pledges,
    notes,
    calculations,
    setLoans,
    back,
    goToStep,
  } = useLoan();

  const [submitting, setSubmitting] = useState(false);
  const queryClient = useQueryClient();

  const totals = useMemo(() => {
    return pledges.reduce(
      (acc, { receipt }) => {
        const calc = calculations[receipt.id];
        if (calc) {
          acc.monthlyPayment += calc.monthlyPayment ?? 0;
          acc.totalInterest += calc.totalInterest ?? 0;
          if (typeof calc.estimatedLoanAmount === "number") {
            acc.estimatedLoanAmount =
              (acc.estimatedLoanAmount ?? 0) + calc.estimatedLoanAmount;
          }
        }
        return acc;
      },
      {
        monthlyPayment: 0,
        totalInterest: 0,
        estimatedLoanAmount: undefined as number | undefined,
      }
    );
  }, [pledges, calculations]);

  if (
    !financier ||
    pledges.length === 0 ||
    Object.keys(calculations).length === 0
  ) {
    return (
      <div className="flex flex-col gap-4 max-w-[720px]">
        <EmptyState
          title="Missing loan details"
          description="We need a financier, at least one receipt, and calculated terms before you can review."
        />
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

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      const records = await Promise.all(
        pledges.map(async ({ receipt, amount }) => {
          const { data } = await loanRoutes.create({
            receiptId: receipt.id,
            amount: Number(amount),
            financierId: financier.id,
            notes: notes.trim() || undefined,
          });
          return data.responseData as LoanRecord;
        })
      );
      setLoans(records);
      queryClient.invalidateQueries({ queryKey: DASHBOARD_SUMMARY_KEY });
      queryClient.invalidateQueries({ queryKey: RECEIPT_STATS_KEY });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
      queryClient.invalidateQueries({
        queryKey: ["loans", "pledgeable-receipts"],
      });
      notifySuccess(
        `${records.length} ${
          records.length === 1 ? "application" : "applications"
        } submitted.`,
        "Loan request sent"
      );
      goToStep(5);
    } catch (err) {
      notifyError(err, "Could not submit loan application");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-[920px]">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-[#101828]">
          Review & Confirm Pledges
        </h2>
        <p className="text-sm text-[#667085]">
          Double-check the numbers before we submit{" "}
          {pledges.length === 1 ? "your loan application" : "your applications"}.
        </p>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
        <h3 className="text-sm font-medium text-[#667085]">
          Selected Financier
        </h3>
        <div className="flex items-center gap-3">
          <span
            className="size-12 rounded-full flex items-center justify-center"
            style={{ background: "#DBE4F9", color: "#0F49D8" }}
          >
            <RiBankLine size={24} />
          </span>
          <span className="flex flex-col">
            <h4 className="text-base font-semibold text-[#101828]">
              {financier.name}
            </h4>
            <p className="text-xs text-[#667085]">
              {financier.interestRate}% p.a
              {financier.tenureMinMonths && financier.tenureMaxMonths
                ? ` • ${financier.tenureMinMonths}–${financier.tenureMaxMonths} months`
                : ""}
            </p>
          </span>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#E5E7EB]">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-[#667085]">Interest rate</span>
            <span className="text-sm font-medium text-[#101828]">
              {financier.interestRate}% p.a
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-[#667085]">Tenure</span>
            <span className="text-sm font-medium text-[#101828]">
              {financier.tenureMinMonths && financier.tenureMaxMonths
                ? `${financier.tenureMinMonths}–${financier.tenureMaxMonths} months`
                : "—"}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-[#667085]">Approval time</span>
            <span className="text-sm font-medium text-[#101828]">
              {financier.approvalTimeHours
                ? `${financier.approvalTimeHours} hours`
                : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-[#667085]">
            Pledged receipts
          </h3>
          <span className="text-sm text-[#667085]">
            <span className="text-lg font-semibold text-[#101828] mr-1">
              {pledges.length}
            </span>
            {pledges.length === 1 ? "receipt" : "receipts"}
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {pledges.map(({ receipt, amount }) => {
            const unit = formatUnit(receipt.unit);
            const calc = calculations[receipt.id];
            return (
              <div
                key={receipt.id}
                className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-4 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
                  <span className="text-xs font-semibold text-[#101828]">
                    Receipt ID: {receipt.receiptNumber}
                  </span>
                  <span className="px-2 py-1 bg-[#ECFDF3] text-[#12B76A] rounded-full text-xs font-medium">
                    Eligible
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-[#667085]">TYPE</span>
                    <span className="text-sm font-medium text-[#101828]">
                      {receipt.commodity ?? "—"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-[#667085]">
                      AVAILABLE QUANTITY
                    </span>
                    <span className="text-sm font-medium text-[#101828]">
                      {receipt.availableQuantity.toLocaleString()}
                      {unit ? ` ${unit}` : ""}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-[#667085]">QUALITY</span>
                    <span className="text-sm font-medium text-[#101828]">
                      {receipt.grade ?? "—"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-[#667085]">
                      PLEDGE AMOUNT
                    </span>
                    <span className="text-sm font-semibold text-[#4F46E5]">
                      {formatMoney(Number(amount))}
                      {unit ? ` ${unit}` : ""}
                    </span>
                  </div>
                  {calc && (
                    <>
                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-[#667085]">
                          MONTHLY PAYMENT
                        </span>
                        <span className="text-sm font-medium text-[#101828]">
                          ₦ {formatMoney(calc.monthlyPayment)}
                        </span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-[#667085]">
                          TOTAL INTEREST
                        </span>
                        <span className="text-sm font-medium text-[#101828]">
                          ₦ {formatMoney(calc.totalInterest)}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {notes.trim() && (
          <div className="flex flex-col gap-1 pt-3 border-t border-[#E5E7EB]">
            <span className="text-xs text-[#667085]">Notes</span>
            <span className="text-sm text-[#101828] leading-relaxed">
              {notes}
            </span>
          </div>
        )}
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
        <h3 className="text-sm font-medium text-[#667085]">
          Aggregate loan terms
        </h3>

        {typeof totals.estimatedLoanAmount === "number" && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-[#667085]">₦</span>
            <span className="text-3xl font-bold text-[#12B76A]">
              {formatMoney(totals.estimatedLoanAmount)}
            </span>
            <span className="text-sm text-[#667085]">estimated loan total</span>
          </div>
        )}

        <div className="flex flex-col gap-3 pt-3 border-t border-[#E5E7EB]">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#667085]">
              Total monthly payment
            </span>
            <span className="text-sm font-semibold text-[#101828]">
              ₦ {formatMoney(totals.monthlyPayment)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#667085]">Total interest</span>
            <span className="text-sm font-medium text-[#101828]">
              ₦ {formatMoney(totals.totalInterest)}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-[#FEF6EE] border border-[#FDB022] rounded-lg p-4 flex items-start gap-3">
        <InfoCircle size={20} color="#FDB022" className="mt-0.5 flex-shrink-0" />
        <div className="flex flex-col gap-1">
          <h4 className="text-sm font-semibold text-[#B54708]">
            Important notice
          </h4>
          <p className="text-xs text-[#B54708]">
            By confirming, you authorize {financier.name} to place a lien on
            each pledged warehouse receipt until the associated loan is repaid
            in full. The pledged commodities cannot be withdrawn or transferred
            during the loan period.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={back}
          disabled={submitting}
          classNames={{ root: "!rounded-lg !border-[#D0D5DD] !px-6" }}
        >
          Back
        </Button>
        <Button
          variant="primary"
          loading={submitting}
          onClick={handleConfirm}
          classNames={{
            root: "!rounded-lg !bg-[#4F46E5] hover:!bg-[#4338CA] !px-6",
          }}
        >
          Confirm {pledges.length === 1 ? "pledge" : "pledges"}
        </Button>
      </div>
    </div>
  );
};
