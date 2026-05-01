"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { TickCircle, ArrowRight } from "iconsax-reactjs";
import { motion } from "framer-motion";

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
    <div className="flex items-center justify-center py-8">
      <div className="flex flex-col items-center gap-5 max-w-[680px] text-center w-full">
        {/* Animated success indicator with concentric pulses */}
        <span className="relative flex items-center justify-center h-28 w-28">
          <motion.span
            aria-hidden
            initial={{ scale: 0.6, opacity: 0.6 }}
            animate={{ scale: 1.6, opacity: 0 }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeOut",
            }}
            className="absolute inline-flex h-24 w-24 rounded-full bg-[#12B76A]/25"
          />
          <motion.span
            aria-hidden
            initial={{ scale: 0.6, opacity: 0.5 }}
            animate={{ scale: 1.4, opacity: 0 }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeOut",
              delay: 0.5,
            }}
            className="absolute inline-flex h-24 w-24 rounded-full bg-[#12B76A]/30"
          />
          <motion.span
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 18,
              delay: 0.1,
            }}
            className="relative inline-flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#12B76A] to-[#039855] ring-8 ring-[#ECFDF3] shadow-[0_18px_44px_-14px_rgba(18,183,106,0.55)]"
          >
            <TickCircle size={36} color="#fff" variant="Bold" />
          </motion.span>
        </span>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.45,
            ease: [0.22, 1, 0.36, 1],
            delay: 0.25,
          }}
          className="flex flex-col gap-1.5"
        >
          <h2 className="text-2xl font-bold tracking-tight text-[#101828]">
            {loans.length === 1
              ? "Loan application submitted"
              : `${loans.length} loan applications submitted`}
          </h2>
          <p className="text-sm text-[#475467] max-w-md mx-auto">
            <span className="font-semibold text-[#101828]">
              {financier?.name ?? "Your financier"}
            </span>{" "}
            will review {loans.length === 1 ? "your pledge" : "each pledge"} and
            get back to you
            {financier?.approvalTimeHours
              ? ` within ~${financier.approvalTimeHours} hours`
              : " shortly"}
            .
          </p>
        </motion.div>

        {pledges.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.45,
              ease: [0.22, 1, 0.36, 1],
              delay: 0.4,
            }}
            className="relative w-full bg-white border border-gray-100 rounded-2xl p-5 flex flex-col gap-3 text-left shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#12B76A] via-[#3CCB7F] to-[#12B76A] opacity-70"
            />

            <div className="flex items-center justify-between pb-3 border-b border-dashed border-gray-200">
              <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
                Applications
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#ECFDF3] text-[#067647] ring-1 ring-inset ring-[#067647]/15">
                <span className="w-1.5 h-1.5 rounded-full bg-[#12B76A]" />
                {loans.length} {loans.length === 1 ? "loan" : "loans"} created
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {pledges.map(({ receipt, amount }, idx) => {
                const unit = formatUnit(receipt.unit);
                const loan = loanByReceiptIndex(idx);
                const calc = calculations[receipt.id];
                return (
                  <div
                    key={receipt.id}
                    className="bg-gradient-to-br from-[#FBFAFF] via-white to-[#FBFAFF] border border-gray-100 rounded-xl p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#101828] tracking-tight">
                        {receipt.receiptNumber}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-[#ECFDF3] text-[#067647] ring-1 ring-inset ring-[#067647]/15">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#12B76A]" />
                        {loan?.status ?? "PENDING"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#667085]">
                        Application ID
                      </span>
                      <span className="text-xs font-mono text-[#101828] break-all">
                        {loan?.id ?? "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#667085]">Pledge</span>
                      <span className="text-xs font-semibold text-[#101828] tabular-nums">
                        {formatMoney(Number(amount))}
                        {unit ? ` ${unit}` : ""}
                      </span>
                    </div>
                    {calc && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#667085]">
                          Monthly payment
                        </span>
                        <span className="text-xs font-bold text-[#3850d9] tabular-nums">
                          ₦ {formatMoney(calc.monthlyPayment)}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {loans.length > 1 && (
              <div className="flex flex-col gap-2 pt-3 border-t border-dashed border-gray-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#667085]">
                    Combined monthly payment
                  </span>
                  <span className="text-sm font-bold text-[#101828] tabular-nums">
                    ₦ {formatMoney(totals.monthlyPayment)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#667085]">
                    Combined total interest
                  </span>
                  <span className="text-sm font-semibold text-[#475467] tabular-nums">
                    ₦ {formatMoney(totals.totalInterest)}
                  </span>
                </div>
              </div>
            )}
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.45,
            ease: [0.22, 1, 0.36, 1],
            delay: 0.55,
          }}
          className="flex items-center gap-3 mt-2"
        >
          <Button
            variant="outline"
            onClick={goReceipts}
            classNames={{
              root: "!rounded-lg !border-[#D0D5DD] !px-4 !h-10 hover:!bg-gray-50 transition-colors",
            }}
          >
            View receipts
          </Button>
          <Button
            variant="primary"
            onClick={goDashboard}
            rightSection={<ArrowRight size={16} color="#fff" />}
            classNames={{
              root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !px-4 !h-10 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0",
            }}
          >
            Back to dashboard
          </Button>
        </motion.div>
      </div>
    </div>
  );
};
