"use client";

import { InfoCircle, MoneyRecive } from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { useTrade } from "./trade-context";
import { useCreateTrade } from "../../hooks/trades/use-create-trade";
import { formatUnit } from "../request-withdrawal/fee-utils";
import { EmptyState } from "../shared/empty-state";

const formatMoney = (amount: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount);

export const Step4ReviewConfirm = () => {
  const {
    receipt,
    marketplace,
    pricePerUnit,
    setTrade,
    next,
    back,
    goToStep,
  } = useTrade();

  const create = useCreateTrade();

  if (!receipt || !marketplace || pricePerUnit === "") {
    return (
      <div className="flex flex-col gap-4 max-w-[720px]">
        <EmptyState
          title="Missing trade details"
          description="Pick a receipt and set a price before reviewing."
        />
        <div>
          <Button
            variant="primary"
            onClick={() => goToStep(1)}
            classNames={{
              root: "!rounded-lg !bg-[#4F46E5] hover:!bg-[#4338CA] !h-11 !px-6",
            }}
          >
            Start over
          </Button>
        </div>
      </div>
    );
  }

  const numericPrice = Number(pricePerUnit);
  const quantity = receipt.quantity ?? 0;
  const unit = formatUnit(receipt.unit);
  const totalPrice = quantity * numericPrice;

  const handleConfirm = async () => {
    const record = await create.mutateAsync({
      receiptId: receipt.id,
      pricePerUnit: numericPrice,
    });
    setTrade(record);
    next();
  };

  return (
    <div className="flex flex-col gap-6 max-w-[720px]">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold text-[#101828]">
          Review & Confirm Listing
        </h2>
        <p className="text-sm text-[#667085]">
          Double-check the numbers before pushing your listing to the exchange.
        </p>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-[#667085]">List price</span>
          <div className="flex items-center gap-2">
            <MoneyRecive size={24} color="#101828" variant="Bold" />
            <span className="text-2xl font-semibold text-[#12B76A]">
              {formatMoney(totalPrice)}
            </span>
          </div>
          <span className="text-xs text-[#667085]">
            {quantity.toLocaleString()}
            {unit ? ` ${unit}` : ""} × ₦ {numericPrice.toLocaleString()}
          </span>
        </div>

        <div className="flex flex-col gap-3 pt-4 border-t border-[#E5E7EB]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#667085]">
              Exchange / Marketplace
            </span>
            <span className="text-sm font-semibold text-[#101828]">
              {marketplace.name}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#667085]">Receipt</span>
            <span className="text-sm font-semibold text-[#101828]">
              {receipt.receiptNumber}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#667085]">Commodity</span>
            <span className="text-sm font-semibold text-[#101828]">
              {receipt.commodity ?? receipt.commodityName ?? "—"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#667085]">Quantity</span>
            <span className="text-sm font-semibold text-[#101828]">
              {quantity.toLocaleString()}
              {unit ? ` ${unit}` : ""}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#667085]">
              Price per unit
            </span>
            <span className="text-sm font-semibold text-[#101828]">
              {formatMoney(numericPrice)}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFBEB] border border-[#FEF0C7] rounded-lg p-4 flex items-start gap-3">
          <InfoCircle size={18} color="#B54708" className="mt-0.5 flex-shrink-0" />
          <p className="text-sm text-[#B54708]">
            <span className="font-semibold">Important notice: </span>
            Pushing this listing places a lien on the receipt. You can cancel
            the listing at any time before a buyer settles to release it back
            to active.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Button
          variant="default"
          onClick={back}
          disabled={create.isPending}
          classNames={{ root: "!rounded-lg !border-[#D0D5DD] !h-11 !px-6" }}
        >
          Back
        </Button>
        <Button
          variant="primary"
          loading={create.isPending}
          onClick={handleConfirm}
          classNames={{
            root: "!rounded-lg !bg-[#4F46E5] hover:!bg-[#4338CA] !h-11 !px-6",
          }}
        >
          Push to exchange
        </Button>
      </div>
    </div>
  );
};
