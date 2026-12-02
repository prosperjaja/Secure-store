import type { Metadata } from "next";

import { AudienceTabs } from "@/src/components/marketing/home/audience-tabs";
import { CommodityBand } from "@/src/components/marketing/home/commodity-band";
import { FinalCta } from "@/src/components/marketing/home/final-cta";
import { Hero } from "@/src/components/marketing/home/hero";
import { ReceiptBento } from "@/src/components/marketing/home/receipt-bento";
import { SecurityBand } from "@/src/components/marketing/home/security-band";
import { Steps } from "@/src/components/marketing/home/steps";

export const metadata: Metadata = {
  title: { absolute: "SecureStore · Digital warehouse receipts" },
  description:
    "Graded, verified warehouse receipts that owners can pledge, sell or collect against, and banks can lend on, with liens held on one shared record.",
};

export default function Home() {
  return (
    <>
      <Hero />
      <CommodityBand />
      <AudienceTabs />
      <ReceiptBento />
      <Steps />
      <SecurityBand />
      <FinalCta />
    </>
  );
}
