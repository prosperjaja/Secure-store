"use client";

import { useState } from "react";
import { Textarea } from "@mantine/core";
import { InfoCircle, Trash, ReceiptItem } from "iconsax-reactjs";
import { motion } from "framer-motion";

import { Button } from "../ui/mantine/button";
import { TextInput } from "../ui/mantine/TextInput";
import { useLoan } from "./loan-context";
import { loanRoutes } from "../../api";
import { formatUnit } from "../request-withdrawal/fee-utils";
import { EmptyState } from "../shared/empty-state";
import { notifyError } from "../../lib/notifications";
import { LoanCalculation } from "../../api/types/loans";

const Field = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-center justify-between">
    <span className="text-xs text-[#667085]">{label}</span>
    <span className="text-xs font-semibold text-[#101828]">{value}</span>
  </div>
);

export const Step3SpecifyAmounts = () => {
  const {
    financier,
    pledges,
    updateAmount,
    removePledge,
    notes,
    setNotes,
    setCalculations,
    next,
    back,
    goToStep,
    onBehalfClientId,
  } = useLoan();

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  if (!financier || pledges.length === 0) {
    return (
      <div className="flex flex-col gap-4 max-w-[720px]">
        <EmptyState
          title="Missing selections"
          description="Pick a financier and at least one receipt to continue."
        />
        <div>
          <Button
            variant="primary"
            onClick={() => goToStep(1)}
            classNames={{
              root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !px-6 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0",
            }}
          >
            Start over
          </Button>
        </div>
      </div>
    );
  }

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    pledges.forEach(({ receipt, amount }) => {
      const n = typeof amount === "number" ? amount : Number(amount);
      if (amount === "" || Number.isNaN(n) || n <= 0) {
        nextErrors[receipt.id] = "Enter an amount greater than zero.";
      } else if (n > receipt.availableQuantity) {
        nextErrors[receipt.id] = `Max: ${receipt.availableQuantity}${
          receipt.unit ? ` ${formatUnit(receipt.unit)}` : ""
        }`;
      }
    });
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleContinue = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      if (onBehalfClientId) {
        // No WM-on-behalf calculate endpoint — record principal only so the
        // review/submit step has data; the financier confirms exact terms.
        const map: Record<string, LoanCalculation> = {};
        pledges.forEach(({ receipt, amount }) => {
          const n = Number(amount);
          map[receipt.id] = {
            principal: n,
            interest: 0,
            totalRepayable: n,
            monthlyPayment: 0,
            tenureMonths: 0,
          } as unknown as LoanCalculation;
        });
        setCalculations(map);
        next();
      } else {
        const results = await Promise.all(
          pledges.map(async ({ receipt, amount }) => {
            const { data } = await loanRoutes.calculate({
              receiptId: receipt.id,
              amount: Number(amount),
              financierId: financier.id,
            });
            return [receipt.id, data.responseData] as const;
          })
        );
        const map: Record<string, LoanCalculation> = {};
        results.forEach(([id, calc]) => {
          map[id] = calc;
        });
        setCalculations(map);
        next();
      }
    } catch (err) {
      notifyError(err, "Could not calculate loan terms");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-[920px]">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold tracking-tight text-[#101828]">
            Specify Pledge Amounts
          </h2>
          <p className="text-sm text-[#667085]">
            Enter the quantity you want to pledge for each selected receipt.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-br from-[#F4F3FF] to-[#EEF2FF] text-[#3850d9] ring-1 ring-inset ring-[#E0DDFF]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#3850d9]" />
          {pledges.length}{" "}
          {pledges.length === 1 ? "receipt" : "receipts"} selected
        </span>
      </div>

      <motion.div
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.05 } },
        }}
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {pledges.map(({ receipt, amount }) => {
          const unit = formatUnit(receipt.unit);
          const error = errors[receipt.id];
          const numericAmount =
            typeof amount === "number" ? amount : Number(amount);
          const valid =
            amount !== "" &&
            !Number.isNaN(numericAmount) &&
            numericAmount > 0 &&
            numericAmount <= receipt.availableQuantity;

          return (
            <motion.div
              key={receipt.id}
              variants={{
                hidden: { opacity: 0, y: 8 },
                show: { opacity: 1, y: 0 },
              }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="relative bg-white border border-gray-100 rounded-2xl p-5 flex flex-col gap-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden"
            >
              <span
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-60"
              />

              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#EEF2FF] to-[#F4F3FF] ring-1 ring-inset ring-[#E0DDFF]">
                    <ReceiptItem size={18} color="#3850d9" variant="Bold" />
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
                      Receipt ID
                    </span>
                    <span className="text-sm font-bold text-[#101828] tracking-tight">
                      {receipt.receiptNumber}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removePledge(receipt.id)}
                  className="p-1.5 text-[#667085] hover:text-[#d92d20] hover:bg-[#FEF3F2] rounded-lg transition-colors cursor-pointer"
                  aria-label="Remove pledge"
                  title="Remove"
                >
                  <Trash size={16} />
                </button>
              </div>

              <span className="inline-flex w-fit items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-[#ECFDF3] text-[#067647] ring-1 ring-inset ring-[#067647]/15">
                <span className="w-1.5 h-1.5 rounded-full bg-[#12B76A]" />
                Eligible
              </span>

              <div className="flex flex-col gap-2 pt-3 border-t border-dashed border-gray-200">
                <Field label="Commodity" value={receipt.commodity ?? "—"} />
                <Field
                  label="Available quantity"
                  value={
                    <span className="tabular-nums">
                      {receipt.availableQuantity.toLocaleString()}
                      {unit ? ` ${unit}` : ""}
                    </span>
                  }
                />
                {receipt.grade && (
                  <Field label="Grade" value={receipt.grade} />
                )}
              </div>

              <div className="flex flex-col gap-2 pt-3 border-t border-gray-100">
                <label className="text-sm font-semibold text-[#344054]">
                  Pledge amount{unit ? ` (${unit})` : ""}
                </label>
                <TextInput
                  type="number"
                  min={0}
                  step="any"
                  variant="default"
                  placeholder={`Enter amount (Max: ${receipt.availableQuantity})`}
                  value={amount === "" ? "" : String(amount)}
                  onChange={(e) => {
                    const raw = e.currentTarget.value;
                    updateAmount(receipt.id, raw === "" ? "" : Number(raw));
                    if (errors[receipt.id]) {
                      setErrors((prev) => {
                        const copy = { ...prev };
                        delete copy[receipt.id];
                        return copy;
                      });
                    }
                  }}
                  classNames={{
                    input: `!h-10 !text-sm tabular-nums ${
                      error ? "!border-red-500" : ""
                    }`,
                  }}
                  rightSection={
                    unit ? (
                      <span className="text-xs text-[#667085] font-semibold uppercase tracking-wider">
                        {unit}
                      </span>
                    ) : undefined
                  }
                />
                {error && (
                  <span className="text-xs font-medium text-[#B42318]">
                    {error}
                  </span>
                )}
                {valid && !error && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#067647]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#12B76A]" />
                    Looks good.
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      <div className="bg-white border border-gray-100 rounded-2xl p-5 flex flex-col gap-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <label
          className="text-sm font-semibold text-[#344054]"
          htmlFor="pledge-notes"
        >
          Notes <span className="text-xs font-normal text-[#98A2B3]">(optional)</span>
        </label>
        <Textarea
          id="pledge-notes"
          placeholder="Anything the financier should know about this pledge?"
          autosize
          minRows={3}
          value={notes}
          onChange={(e) => setNotes(e.currentTarget.value)}
          classNames={{ input: "!text-sm !border-[#D0D5DD]" }}
        />
        <p className="text-xs text-[#667085]">
          The same note will be attached to every pledge you submit.
        </p>
      </div>

      <div className="relative overflow-hidden rounded-2xl p-4 flex items-start gap-3 bg-gradient-to-br from-[#EEF2FF] via-white to-[#F4F3FF] border border-[#E0DDFF]">
        <div className="pointer-events-none absolute -top-10 -right-8 w-32 h-32 rounded-full bg-[#7a4cff]/10 blur-3xl" />
        <span className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#E0DDFF] shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex-shrink-0">
          <InfoCircle size={16} color="#3850d9" />
        </span>
        <p className="relative text-xs text-[#475467] leading-relaxed">
          We&apos;ll calculate monthly payment and total interest for each
          pledge using{" "}
          <span className="font-semibold text-[#101828]">{financier.name}</span>
          &apos;s rate of{" "}
          <span className="font-semibold text-[#101828]">
            {financier.interestRate}% p.a
          </span>{" "}
          before you confirm.
        </p>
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
          onClick={handleContinue}
          classNames={{
            root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !px-6 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0",
          }}
        >
          Continue to review
        </Button>
      </div>
    </div>
  );
};
