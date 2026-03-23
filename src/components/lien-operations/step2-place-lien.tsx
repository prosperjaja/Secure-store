"use client";

import { useState } from "react";
import { Button } from "../ui/mantine/button";

interface Step2Props {
  onNext: () => void;
  onBack: () => void;
  receiptId: string;
}

const receiptDetails = {
  receiptNumber: "WHR-2024-00523",
  commodity: "Soyabean",
  quantity: "500MT",
  value: "200,000",
  currentStatus: "Pledged",
};

export const Step2PlaceLien = ({ onNext, onBack, receiptId }: Step2Props) => {
  const [selectedReceipt, setSelectedReceipt] = useState("");
  const [note, setNote] = useState("");

  return (
    <div className="flex flex-col gap-5 max-w-[600px]">
      <div>
        <h2 className="text-lg font-bold text-[#101828]">
          Place Lien – {receiptId}
        </h2>
        <p className="text-sm text-[#667085] mt-0.5">
          Review receipt details and confirm operation
        </p>
      </div>

      {/* Receipt Details Card */}
      <div className="border border-[#E5E7EB] rounded-xl p-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#667085]">Receipt Number</span>
            <span className="text-sm font-medium text-[#101828]">
              {receiptDetails.receiptNumber}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#667085]">Commodity</span>
            <span className="text-sm font-medium text-[#101828]">
              {receiptDetails.commodity}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#667085]">Quantity</span>
            <span className="text-sm font-medium text-[#101828]">
              {receiptDetails.quantity}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#667085]">Value</span>
            <span className="text-sm font-medium text-[#101828]">
              {receiptDetails.value}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#667085]">Current Status</span>
            <div
              className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full"
              style={{ backgroundColor: "#eef2ff" }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#4F46E5]" />
              <span className="text-xs text-[#4F46E5]">
                {receiptDetails.currentStatus}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Select Warehouse Receipt */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-[#344054]">
          Select warehouse receipt
        </label>
        <select
          value={selectedReceipt}
          onChange={(e) => setSelectedReceipt(e.target.value)}
          className="w-full h-10 px-3 border border-[#D0D5DD] rounded-lg text-sm text-[#667085] bg-white appearance-none cursor-pointer"
        >
          <option value="">e.g., WR-2024-0XXX</option>
          <option value="WR-2024-0001">WR-2024-0001</option>
          <option value="WR-2024-0002">WR-2024-0002</option>
        </select>
      </div>

      {/* Note */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-[#344054]">Note</label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add note or remark here..."
          className="w-full h-24 px-3 py-2 border border-[#D0D5DD] rounded-lg text-sm text-[#101828] placeholder:text-[#667085] resize-none"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={onBack}
          classNames={{
            root: "!rounded-lg !px-6 !border-[#D0D5DD] !text-[#344054] !bg-white hover:!bg-gray-50",
          }}
        >
          Back
        </Button>
        <Button
          onClick={onNext}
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
