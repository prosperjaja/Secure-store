import type { Metadata } from "next";

import { CtaBand } from "@/src/components/marketing/cta-band";
import { Journey } from "@/src/components/marketing/journey";
import { Marker, ReceiptCard } from "@/src/components/marketing/receipt-card";
import { Reveal } from "@/src/components/marketing/reveal";
import {
  PageHeader,
  Section,
  SectionHeading,
} from "@/src/components/marketing/ui";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "Follow one lot of maize from the warehouse gate to the bank: graded, approved, receipted, pledged, held under a lien and released.",
};

const PARTS = [
  {
    title: "One owner",
    body: "Issued to a single depositor. Only they can pledge it, sell it or withdraw from it.",
  },
  {
    title: "A grade you can check",
    body: "Measured at intake against the warehouse's own grading standards, with every measurement kept.",
  },
  {
    title: "Quantities that add up",
    body: "Recorded to three decimal places. Pledge part of it and the receipt splits, so the pieces always add up to what's in store.",
  },
  {
    title: "A real place",
    body: "The warehouse and the bay where the goods sit, so everyone knows where to find them.",
  },
  {
    title: "A status that's always current",
    body: "Free, pledged, under lien, held for a withdrawal or listed for sale, and exactly how much of each.",
  },
  {
    title: "A history that can't be rewritten",
    body: "Every deposit, split, pledge, release and withdrawal is added to the ledger. Nothing is edited after the fact.",
  },
];

const OPTIONS = [
  {
    title: "Collect it",
    body: "Ask to withdraw some or all of it. The fee is shown before you confirm and paid into your warehouse's account. Once an administrator approves, the warehouse hands the goods over.",
  },
  {
    title: "Sell it",
    body: "List the receipt on the marketplace at your own price per unit. It stays reserved for 14 days, until it sells or you take it down, and the buyer gets a receipt of their own.",
  },
  {
    title: "Borrow against it",
    body: "Pledge some of it to a bank that lends at your warehouse. If the bank accepts, a lien holds those goods until it releases them, usually once the loan is repaid.",
  },
];

export default function HowItWorks() {
  return (
    <>
      <PageHeader
        eyebrow="How it works"
        title="From the warehouse gate to the bank, on one receipt."
        lead="Follow one example: 100 tonnes of maize stored at a warehouse in Kano. Each step changes the same receipt, and everyone involved sees it change."
      />

      <Section label="The journey">
        <Journey />
      </Section>

      <Section id="receipt" tone="muted" label="Inside a receipt">
        <div className="grid items-start gap-14 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] lg:gap-20">
          <Reveal className="order-2 lg:order-1">
            <ReceiptCard
              markers
              status={{ label: "Part under lien", tone: "financed" }}
              free={75}
              liened={25}
              ledger={[
                { date: "16 Sep", text: "Pledge accepted, lien placed", by: "Harvest Bank" },
                { date: "15 Sep", text: "25 MT pledged at ₦21,250,000", by: "Amina Bello" },
                { date: "12 Sep", text: "Approved, receipt issued", by: "Tolu Adeyemi" },
                { date: "12 Sep", text: "100 MT deposited, graded Grade 2", by: "Musa Ibrahim" },
              ]}
            />
            <p className="mt-4 text-[13px] text-gray-500">
              An example receipt. The bank sees exactly the same figures.
            </p>
          </Reveal>
          <div className="order-1 lg:order-2">
            <Reveal>
              <SectionHeading
                eyebrow="Inside a receipt"
                title="Everything a lender needs, on one page."
                lead="A SecureStore receipt is a live record, kept current by the warehouse, the owner and the bank."
              />
            </Reveal>
            <ol className="mt-10 grid gap-x-10 gap-y-7 sm:grid-cols-2">
              {PARTS.map((p, i) => (
                <li key={p.title}>
                  <Reveal delay={(i % 2) * 0.05} className="flex gap-3.5">
                    <Marker n={i + 1} className="mt-[3px]" />
                    <div>
                      <h3 className="text-[16px] font-semibold text-gray-900">
                        {p.title}
                      </h3>
                      <p className="mt-1.5 text-[15px] leading-[1.65] text-gray-600">
                        {p.body}
                      </p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Section>

      <Section label="What owners can do">
        <Reveal>
          <SectionHeading
            eyebrow="Then, when the time is right"
            title="Collect it, sell it or borrow against it."
            lead="Whatever the owner chooses, the receipt records it, and the warehouse and any bank involved see it straight away."
          />
        </Reveal>
        <div className="mt-14 grid gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200 md:grid-cols-3">
          {OPTIONS.map((o) => (
            <div key={o.title} className="bg-white p-7 sm:p-8">
              <h3 className="site-heading text-[1.25rem] font-semibold text-gray-900">
                {o.title}
              </h3>
              <p className="mt-3 text-[15.5px] leading-[1.65] text-gray-600">
                {o.body}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-6 max-w-2xl text-[14.5px] leading-relaxed text-gray-500">
          The loan itself is agreed between the owner and the bank. SecureStore
          keeps the receipt, its valuation and the bank&apos;s lien on one
          record while the loan runs.
        </p>
      </Section>

      <CtaBand />
    </>
  );
}
