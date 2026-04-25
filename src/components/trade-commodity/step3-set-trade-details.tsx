"use client";

import { InfoCircle } from "iconsax-reactjs";

import { TextInput } from "../ui/mantine/TextInput";
import { Button } from "../ui/mantine/button";
import { useTrade } from "./trade-context";
import { formatUnit } from "../request-withdrawal/fee-utils";

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(value);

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
        <h2 className="text-xl font-semibold text-[#101828]">
          Configure trade details
        </h2>
        <p className="text-sm text-[#667085]">
          Set the price per unit. Buyers will see the total list price below.
        </p>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-[#344054]">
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
              input: "!h-11 !text-sm !border-[#D0D5DD]",
            }}
          />
          {!validPrice && pricePerUnit !== "" && (
            <span className="text-xs text-red-500">
              Price must be greater than zero.
            </span>
          )}
        </div>

        {receipt && (
          <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#667085]">Receipt</span>
              <span className="font-medium text-[#101828]">
                {receipt.receiptNumber}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#667085]">Quantity to list</span>
              <span className="font-medium text-[#101828]">
                {(receipt.quantity ?? 0).toLocaleString()}
                {unit ? ` ${unit}` : ""}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#667085]">Price per unit</span>
              <span className="font-medium text-[#101828]">
                {validPrice ? `₦ ${formatMoney(numericPrice)}` : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#E5E7EB]">
              <span className="text-sm font-semibold text-[#101828]">
                Estimated total list price
              </span>
              <span className="text-base font-semibold text-[#12B76A]">
                {validPrice ? `₦ ${formatMoney(total)}` : "—"}
              </span>
            </div>
          </div>
        )}

        <div className="bg-[#EFF8FF] border border-[#B2DDFF] rounded-lg p-4 flex items-start gap-3">
          <InfoCircle size={18} color="#175CD3" className="mt-0.5 flex-shrink-0" />
          <p className="text-sm text-[#175CD3]">
            <span className="font-semibold">Auto-Lien Notice: </span>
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
            root: "!rounded-lg !bg-[#4F46E5] hover:!bg-[#4338CA] !h-11 !px-6",
          }}
        >
          Review & Confirm
        </Button>
      </div>
    </div>
  );
};
