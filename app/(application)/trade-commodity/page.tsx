"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "iconsax-reactjs";

import { TradeCommoditySetup } from "@/src/components/trade-commodity/trade-commodity-setup";

const TradeCommodityPage = () => {
  const router = useRouter();

  return (
    <div className="flex-1 flex flex-col overflow-auto bg-[#F9FAFB]">
      <header className="flex items-center gap-3 p-6 bg-white border-b border-[#E5E7EB]">
        <button
          className="p-2 hover:bg-[#F3F4F6] rounded-lg transition-colors cursor-pointer"
          onClick={() => router.back()}
        >
          <ArrowLeft size={20} color="#101828" />
        </button>
        <div className="flex flex-col flex-1">
          <h1 className="text-xl font-semibold text-[#101828]">
            Trade your commodity
          </h1>
          <p className="text-sm text-[#667085]">
            List your warehouse receipts on the exchange to sell your
            commodities. Once listed, your receipt is locked under a temporary
            lien until the trade is settled or cancelled.
          </p>
        </div>
      </header>

      <div className="flex-1 overflow-auto">
        <TradeCommoditySetup />
      </div>
    </div>
  );
};

export default TradeCommodityPage;
