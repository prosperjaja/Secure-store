"use client";

import { useState } from "react";
import clsx from "clsx";
import { Link1 } from "iconsax-reactjs";
import { Button } from "../ui/mantine/button";

export type OperationType = "place" | "release";

interface Step1Props {
  onNext: (type: OperationType) => void;
  selectedType?: OperationType;
}

export const Step1SelectOperation = ({
  onNext,
  selectedType: initialType,
}: Step1Props) => {
  const [selectedType, setSelectedType] = useState<OperationType | null>(
    initialType || null
  );
  const [selectedReceipt, setSelectedReceipt] = useState("");

  return (
    <div className="flex flex-col gap-5 max-w-[600px]">
      <div>
        <h2 className="text-lg font-bold text-[#101828]">
          Select Operation Type
        </h2>
        <p className="text-sm text-[#667085] mt-0.5">
          Choose whether to place or release a lien
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={() => setSelectedType("place")}
          className={clsx(
            "border rounded-xl p-4 flex flex-col gap-2 text-left cursor-pointer transition-all",
            selectedType === "place"
              ? "border-[#4F46E5] bg-[#F5F5FF]"
              : "border-[#E5E7EB] bg-white hover:border-[#D0D5DD]"
          )}
        >
          <Link1 size={20} color="#667085" />
          <p className="text-sm font-semibold text-[#101828]">Place Lien</p>
          <p className="text-xs text-[#667085]">
            Create a new lien on a pledge warehouse receipt
          </p>
        </button>

        <button
          onClick={() => setSelectedType("release")}
          className={clsx(
            "border rounded-xl p-4 flex flex-col gap-2 text-left cursor-pointer transition-all",
            selectedType === "release"
              ? "border-[#4F46E5] bg-[#F5F5FF]"
              : "border-[#E5E7EB] bg-white hover:border-[#D0D5DD]"
          )}
        >
          <Link1 size={20} color="#667085" />
          <p className="text-sm font-semibold text-[#101828]">Release Lien</p>
          <p className="text-xs text-[#667085]">
            Release an existing lien from a pledged receipt
          </p>
        </button>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-[#344054]">
          Select warehouse receipt
        </label>
        <select
          value={selectedReceipt}
          onChange={(e) => setSelectedReceipt(e.target.value)}
          className="w-full h-10 px-3 border border-[#D0D5DD] rounded-lg text-sm text-[#667085] bg-white appearance-none cursor-pointer"
        >
          <option value="">Choose a warehouse receipt.....</option>
          <option value="WHR-2024-00523">WHR-2024-00523</option>
          <option value="WHR-2024-00524">WHR-2024-00524</option>
          <option value="WHR-2024-00525">WHR-2024-00525</option>
        </select>
      </div>

      <div className="flex justify-end">
        <Button
          disabled={!selectedType || !selectedReceipt}
          onClick={() => selectedType && onNext(selectedType)}
          classNames={{
            root: "!rounded-lg !bg-[#4F46E5] hover:!bg-[#4338CA] !px-8 !text-white",
          }}
        >
          Continue
        </Button>
      </div>
    </div>
  );
};
