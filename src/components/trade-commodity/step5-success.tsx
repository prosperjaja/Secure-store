"use client";

import { useRouter } from "next/navigation";
import { TickCircle } from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { useTrade } from "./trade-context";
import { formatUnit } from "../request-withdrawal/fee-utils";

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(value);

export const Step5Success = () => {
  const router = useRouter();
  const { trade, receipt, reset, goToStep } = useTrade();

  const unit = formatUnit(receipt?.unit);

  const goDashboard = () => {
    reset();
    router.push("/dashboard");
  };

  const newListing = () => {
    reset();
    goToStep(1);
  };

  return (
    <div className="flex items-center justify-center py-8">
      <div className="flex flex-col items-center gap-4 max-w-[560px] text-center w-full">
        <span className="relative flex items-center justify-center">
          <span className="absolute inline-flex h-20 w-20 rounded-full bg-[#ECFDF3]" />
          <span className="relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#D1FADF] ring-8 ring-[#ECFDF3]">
            <TickCircle size={32} color="#039855" variant="Bold" />
          </span>
        </span>

        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-[#101828]">
            Listing pushed to the exchange
          </h2>
          <p className="text-sm text-[#667085]">
            Buyers can now place orders against your receipt. You&apos;ll see
            updates as soon as a settlement begins.
          </p>
        </div>

        {trade && (
          <div className="w-full bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-col gap-3 text-left">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#667085]">Reference</span>
              <span className="text-sm font-mono text-[#101828] break-all">
                {trade.reference}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#667085]">Listing ID</span>
              <span className="text-sm font-mono text-[#101828] break-all">
                {trade.id}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#667085]">Receipt</span>
              <span className="text-sm font-medium text-[#101828]">
                {trade.listedReceipt}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#667085]">Quantity</span>
              <span className="text-sm font-medium text-[#101828]">
                {trade.quantity.toLocaleString()}
                {unit ? ` ${unit}` : ""}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#667085]">Price per unit</span>
              <span className="text-sm font-medium text-[#101828]">
                {formatMoney(trade.pricePerUnit)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#667085]">Total list price</span>
              <span className="text-sm font-semibold text-[#12B76A]">
                {formatMoney(trade.totalPrice)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#667085]">Status</span>
              <span className="text-xs font-medium text-[#067647] bg-[#ECFDF3] border border-[#ABEFC6] rounded-full px-2 py-0.5">
                {trade.status ?? "OPEN"}
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 mt-2">
          <Button
            variant="default"
            onClick={newListing}
            classNames={{ root: "!rounded-lg !border-[#D0D5DD] !h-11 !px-4" }}
          >
            List another receipt
          </Button>
          <Button
            variant="primary"
            onClick={goDashboard}
            classNames={{
              root: "!rounded-lg !bg-[#4F46E5] hover:!bg-[#4338CA] !h-11 !px-4",
            }}
          >
            Back to dashboard
          </Button>
        </div>
      </div>
    </div>
  );
};
