"use client";

import { useState } from "react";
import { Copy, TickCircle } from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { useWithdrawal } from "./withdrawal-context";
import { useConfirmWithdrawalPayment } from "../../hooks/withdrawals/use-confirm-withdrawal-payment";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { formatCurrency } from "./fee-utils";

// Demo-only payment rail. The backend does not yet return bank details in
// the create-withdrawal response, so we surface the Fairmoney demo account
// that matches the product spec.
const DEMO_PAYMENT = {
  bankName: "Fairmoney Microfinance Bank LTD",
  accountNumber: "1234567890",
  accountName: "John Doe",
};

export const Step3Payment = () => {
  const { withdrawal, calculation, back, goToStep } = useWithdrawal();
  const confirm = useConfirmWithdrawalPayment();
  const [copied, setCopied] = useState(false);

  if (!withdrawal) {
    return (
      <div className="flex flex-col gap-4 max-w-[720px]">
        <p className="text-sm text-[#667085]">
          We couldn&apos;t find an in-progress withdrawal. Please start again.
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

  const amount = calculation?.totalFee ?? 0;
  const reference = withdrawal.id;

  const copyAccountNumber = async () => {
    try {
      await navigator.clipboard.writeText(DEMO_PAYMENT.accountNumber);
      setCopied(true);
      notifySuccess("Account number copied to clipboard.", "Copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      notifyError(err, "Couldn't copy account number");
    }
  };

  const handleConfirm = async () => {
    await confirm.mutateAsync(withdrawal.id);
    goToStep(4);
  };

  return (
    <div className="flex flex-col gap-6 max-w-[720px]">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-[#101828]">Payment</h2>
        <p className="text-sm text-[#667085]">
          Please make a transfer of{" "}
          <span className="font-semibold text-[#101828]">
            ₦{formatCurrency(amount)}
          </span>{" "}
          to the account below and confirm.
        </p>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs text-[#667085]">Bank name</span>
          <span className="text-base font-semibold text-[#101828]">
            {DEMO_PAYMENT.bankName}
          </span>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[#E5E7EB]">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-[#667085]">Account number</span>
            <span className="text-2xl font-bold text-[#101828] tracking-wide">
              {DEMO_PAYMENT.accountNumber}
            </span>
          </div>
          <Button
            variant="primary"
            onClick={copyAccountNumber}
            classNames={{
              root: "!rounded-lg !bg-[#4F46E5] hover:!bg-[#4338CA] !text-sm",
            }}
            leftSection={
              copied ? (
                <TickCircle size={16} color="#fff" variant="Bold" />
              ) : (
                <Copy size={16} color="#fff" />
              )
            }
          >
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>

        <div className="flex flex-col gap-1 pt-3 border-t border-[#E5E7EB]">
          <span className="text-xs text-[#667085]">Account name</span>
          <span className="text-base font-medium text-[#101828]">
            {DEMO_PAYMENT.accountName}
          </span>
        </div>

        <div className="flex flex-col gap-1 pt-3 border-t border-[#E5E7EB]">
          <span className="text-xs text-[#667085]">Amount</span>
          <span className="text-base font-semibold text-[#101828]">
            ₦{formatCurrency(amount)}
          </span>
        </div>

        <div className="flex flex-col gap-1 pt-3 border-t border-[#E5E7EB]">
          <span className="text-xs text-[#667085]">Reference</span>
          <span className="text-sm font-mono text-[#101828] break-all">
            {reference}
          </span>
        </div>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-4">
        <h3 className="text-base font-semibold text-[#101828]">
          Confirm payment
        </h3>
        <p className="text-sm text-[#667085]">
          Once you&apos;ve completed the bank transfer, click the button below so
          we can verify and finalise your withdrawal.
        </p>
        <Button
          variant="primary"
          loading={confirm.isPending}
          onClick={handleConfirm}
          classNames={{
            root: "!rounded-lg !bg-[#4F46E5] hover:!bg-[#4338CA] w-fit",
          }}
        >
          Yes, I have made payment
        </Button>
      </div>

      <div className="flex items-center justify-start">
        <Button
          variant="outline"
          onClick={back}
          disabled={confirm.isPending}
          classNames={{ root: "!rounded-lg !border-[#D0D5DD] !px-6" }}
        >
          Back
        </Button>
      </div>
    </div>
  );
};
