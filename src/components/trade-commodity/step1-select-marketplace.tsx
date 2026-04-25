"use client";

import clsx from "clsx";
import { InfoCircle } from "iconsax-reactjs";

import { Button } from "../ui/mantine/button";
import { DEFAULT_MARKETPLACE, useTrade } from "./trade-context";

const MARKETPLACES = [DEFAULT_MARKETPLACE];

export const Step1SelectMarketplace = () => {
  const { marketplace, setMarketplace, next } = useTrade();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold text-[#101828]">
          Select Marketplace for trade
        </h2>
        <p className="text-sm text-[#667085]">
          Listings are routed to the exchange below. Future releases will let
          you compare exchanges side by side.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {MARKETPLACES.map((m) => {
          const isSelected = marketplace?.id === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMarketplace(m)}
              className={clsx(
                "text-left border rounded-xl p-4 cursor-pointer transition-all hover:shadow-md",
                isSelected
                  ? "border-[#4F46E5] bg-[#F5F3FF]"
                  : "border-[#E5E7EB] bg-white"
              )}
            >
              <div className="flex items-start gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-[#DC2626] flex-shrink-0">
                  <span className="text-white text-sm font-bold">E</span>
                </div>
                <div className="flex-1">
                  <h3 className="text-base font-semibold text-[#101828] mb-1">
                    {m.name}
                  </h3>
                  <p className="text-sm text-[#667085] mb-3">{m.description}</p>

                  <div className="grid grid-cols-2 gap-y-2">
                    <div className="flex flex-col">
                      <span className="text-xs text-[#667085]">Trading fee</span>
                      <span className="text-sm font-medium text-[#101828]">
                        {m.tradingFee}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs text-[#667085]">Settlement</span>
                      <span className="text-sm font-medium text-[#101828]">
                        {m.settlementTime}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs text-[#667085]">
                        Minimum listing
                      </span>
                      <span className="text-sm font-medium text-[#101828]">
                        {m.minimumListing}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs text-[#667085]">Payment</span>
                      <span className="text-sm font-medium text-[#101828]">
                        {m.paymentMethod}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  className={clsx(
                    "w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0",
                    isSelected
                      ? "border-[#4F46E5] bg-[#4F46E5]"
                      : "border-[#D0D5DD]"
                  )}
                >
                  {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="bg-[#EFF8FF] border border-[#B2DDFF] rounded-lg p-4 flex items-start gap-3">
        <InfoCircle size={20} color="#175CD3" className="mt-0.5 flex-shrink-0" />
        <p className="text-sm text-[#175CD3]">
          Once your listing goes live, the warehouse receipt is locked under a
          temporary lien until the trade is settled or cancelled.
        </p>
      </div>

      <div className="flex items-center justify-end">
        <Button
          variant="primary"
          disabled={!marketplace}
          onClick={() => next()}
          classNames={{
            root: "!rounded-lg !bg-[#4F46E5] hover:!bg-[#4338CA] !h-11 !px-6",
          }}
        >
          Continue
        </Button>
      </div>
    </div>
  );
};
