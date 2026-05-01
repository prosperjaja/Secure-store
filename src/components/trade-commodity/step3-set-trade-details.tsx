"use client";

import { InfoCircle } from "iconsax-reactjs";

import { TextInput } from "../ui/mantine/TextInput";
import { Button } from "../ui/mantine/button";
import { useTrade } from "./trade-context";
import { formatUnit } from "../request-withdrawal/fee-utils";

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(value);

const Row = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-center justify-between">
    <span className="text-xs font-medium text-[#667085]">{label}</span>
    <span className="text-sm font-semibold text-[#101828]">{value}</span>
  </div>
);

export const Step3SetTradeDetails = () => {
  const { receipt, pricePerUnit, setPricePerUnit, next, back } = useTrade();

  const unit = formatUnit(receipt?.unit);
  const numericPrice =
    typeof pricePerUnit === "number" ? pricePerUnit : Number(pricePerUnit);
  const validPrice = pricePerUnit !== "" && numericPrice > 0;
  const total = receipt?.quantity ? numericPrice * receipt.quantity : 0;

  return (
    <div className="flex flex-col gap-6 w-full max-w-[720px]">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold tracking-tight text-[#101828]">
          Configure trade details
        </h2>
        <p className="text-sm text-[#667085]">
          Set the price per unit. Buyers will see the total list price below.
        </p>
      </div>

      <div className="relative bg-white border border-gray-100 rounded-2xl p-5 flex flex-col gap-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-60"
        />

        <div className="flex flex-col gap-2">
          <label className="text-sm font-semibold text-[#344054]">
            Price per unit{unit ? ` (₦ per ${unit})` : " (₦)"}
          </label>
          <TextInput
            type="number"
            min={0}
            step="any"
            placeholder="Enter your price per unit"
            value={pricePerUnit === "" ? "" : String(pricePerUnit)}
            onChange={(e) => {
              const raw = e.currentTarget.value;
              setPricePerUnit(raw === "" ? "" : Number(raw));
            }}
            classNames={{
              input: "!h-11 !text-sm !border-[#D0D5DD] tabular-nums",
            }}
          />
          {!validPrice && pricePerUnit !== "" && (
            <span className="text-xs font-medium text-[#B42318]">
              Price must be greater than zero.
            </span>
          )}
        </div>

        {receipt && (
          <div className="bg-gradient-to-br from-[#FBFAFF] via-white to-[#FBFAFF] border border-gray-100 rounded-xl p-4 flex flex-col gap-2.5">
            <Row label="Receipt" value={receipt.receiptNumber} />
            <Row
              label="Quantity to list"
              value={
                <span className="tabular-nums">
                  {(receipt.quantity ?? 0).toLocaleString()}
                  {unit ? ` ${unit}` : ""}
                </span>
              }
            />
            <Row
              label="Price per unit"
              value={
                validPrice ? (
                  <span className="tabular-nums">
                    ₦ {formatMoney(numericPrice)}
                  </span>
                ) : (
                  "—"
                )
              }
            />
            <div className="flex items-center justify-between pt-3 border-t border-dashed border-gray-200">
              <span className="text-sm font-bold tracking-tight text-[#101828]">
                Estimated total list price
              </span>
              <span className="text-lg font-bold tabular-nums bg-gradient-to-r from-[#3850d9] to-[#7a4cff] bg-clip-text text-transparent">
                {validPrice ? `₦ ${formatMoney(total)}` : "—"}
              </span>
            </div>
          </div>
        )}

        <div className="relative overflow-hidden bg-gradient-to-br from-[#EFF8FF] via-white to-[#F0F7FF] border border-[#B2DDFF]/60 rounded-xl p-4 flex items-start gap-3">
          <div className="pointer-events-none absolute -top-8 -right-8 w-32 h-32 rounded-full bg-[#175CD3]/10 blur-3xl" />
          <span className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#B2DDFF] flex-shrink-0 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <InfoCircle size={16} color="#175CD3" variant="Bold" />
          </span>
          <p className="relative text-sm text-[#175CD3] leading-relaxed">
            <span className="font-bold">Auto-Lien Notice: </span>
            Once listed, a temporary lien is placed on this receipt. You can
            cancel the listing any time before settlement to release it.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Button
          variant="default"
          onClick={back}
          classNames={{ root: "!rounded-lg !border-[#D0D5DD] !h-11 !px-6" }}
        >
          Back
        </Button>
        <Button
          variant="primary"
          disabled={!validPrice || !receipt}
          onClick={() => next()}
          classNames={{
            root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !h-11 !px-6 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0 disabled:!opacity-50 disabled:!shadow-none",
          }}
        >
          Review &amp; Confirm
        </Button>
      </div>
    </div>
  );
};
