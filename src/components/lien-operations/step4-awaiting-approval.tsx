"use client";

import { Button } from "../ui/mantine/button";
import { Warning2 } from "iconsax-reactjs";

interface Step4Props {
  receiptId: string;
}

export const Step4AwaitingApproval = ({ receiptId }: Step4Props) => {
  return (
    <div className="flex flex-col items-center justify-center flex-1">
      <div className="border border-[#E5E7EB] rounded-xl p-8 flex flex-col items-center gap-4 max-w-[450px] w-full">
        <Warning2 size={40} color="#F59E0B" variant="Bold" />

        <h3 className="text-lg font-bold text-[#101828]">
          Awaiting Approval
        </h3>

        <p className="text-sm text-[#667085] text-center">
          Transaction ID: TXN-64295501: Message has been sent to supervisor for
          approval.
        </p>

        <p className="text-xs text-[#667085]">Receipt</p>
        <p className="text-sm font-bold text-[#101828]">{receiptId}</p>

        <div className="flex items-center gap-3 mt-2">
          <Button
            variant="outline"
            classNames={{
              root: "!rounded-lg !px-4 !border-[#D0D5DD] !text-[#344054] !bg-white hover:!bg-gray-50",
            }}
          >
            View All Receipt
          </Button>
          <Button
            classNames={{
              root: "!rounded-lg !px-4 !bg-[#4F46E5] hover:!bg-[#4338CA] !text-white",
            }}
          >
            View Receipt Details
          </Button>
        </div>
      </div>
    </div>
  );
};
