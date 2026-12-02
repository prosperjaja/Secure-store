import type { Metadata } from "next";

import { CtaBand } from "@/src/components/marketing/cta-band";
import { Reveal } from "@/src/components/marketing/reveal";
import {
  PageHeader,
  Section,
  SectionHeading,
} from "@/src/components/marketing/ui";

export const metadata: Metadata = {
  title: "Fees",
  description:
    "Storage fees on SecureStore are set by each warehouse, for each commodity, and worked out before you confirm a withdrawal.",
};

const RULES = [
  {
    title: "Set by your warehouse, for each commodity",
    body: "Per tonne a month or a day, per bag a week, or a flat rate. Different commodities can be priced differently.",
  },
  {
    title: "Free days come first",
    body: "If your warehouse offers a grace period, storage in those first days costs nothing.",
  },
  {
    title: "Quoted before you confirm",
    body: "Ask to withdraw and you see the storage fee and the handling fee before you commit to anything.",
  },
  {
    title: "Fixed when you pay",
    body: "Your fee covers storage up to the day you plan to collect. It doesn't creep up while you wait for the goods to be handed over.",
  },
  {
    title: "Late only if you're late",
    body: "Collect after your planned day and the extra days are charged, plus your warehouse's late penalty.",
  },
  {
    title: "Paid into the right account",
    body: "Your warehouse's bank account appears in the app with your payment reference, so the money lands where it should.",
  },
];

const QuoteLine = ({
  label,
  hint,
  value,
}: {
  label: string;
  hint?: string;
  value: string;
}) => (
  <div className="flex items-start justify-between gap-4 py-3.5">
    <div className="min-w-0">
      <p className="text-[14px] text-gray-900">{label}</p>
      {hint && <p className="mt-0.5 text-[12.5px] text-gray-500">{hint}</p>}
    </div>
    <p className="shrink-0 text-[14px] font-medium text-gray-900 tabular-nums">
      {value}
    </p>
  </div>
);

export default function Fees() {
  return (
    <>
      <PageHeader
        eyebrow="Fees"
        title="Know the cost before you commit."
        lead="Storage fees are set by each warehouse, for each commodity, and worked out before you confirm a withdrawal. What you're quoted is what you pay."
      />

      <Section label="How storage is charged">
        <div className="grid items-start gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:gap-20">
          <div>
            <Reveal>
              <SectionHeading
                eyebrow="Storage fees"
                title="Simple rules, applied the same way every time."
              />
            </Reveal>
            <dl className="mt-10 grid gap-x-10 sm:grid-cols-2">
              {RULES.map((r, i) => (
                <Reveal
                  key={r.title}
                  delay={(i % 2) * 0.05}
                  className="border-t border-gray-200 py-6"
                >
                  <dt className="text-[16px] font-semibold text-gray-900">
                    {r.title}
                  </dt>
                  <dd className="mt-2 text-[15px] leading-[1.65] text-gray-600">
                    {r.body}
                  </dd>
                </Reveal>
              ))}
            </dl>
          </div>

          <Reveal delay={0.08} className="flex flex-col gap-4 lg:sticky lg:top-28">
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-[0_32px_64px_-40px_rgba(6,36,30,0.35)]">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-gray-500">
                    Withdrawal quote
                  </p>
                  <p className="mt-1.5 text-[16px] font-semibold text-gray-900">
                    2 MT of maize · Kano Central Store
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 text-[12px] font-medium text-gray-600">
                  Example
                </span>
              </div>
              <div className="mt-3 divide-y divide-gray-100 border-y border-gray-100">
                <QuoteLine
                  label="Storage"
                  hint="32 days, the first 7 free · ₦250 a tonne a day"
                  value="₦12,500"
                />
                <QuoteLine
                  label="Handling"
                  hint="Set by the warehouse company"
                  value="₦10,000"
                />
              </div>
              <div className="flex items-end justify-between gap-4 pt-4">
                <p className="text-[14px] font-semibold text-gray-900">
                  Total to pay
                </p>
                <p className="site-heading text-[1.75rem] font-semibold leading-none text-gray-900 tabular-nums">
                  ₦22,500
                </p>
              </div>
              <p className="mt-4 text-[13px] text-gray-500">
                Covers storage through 20 Sep 2026, the planned collection day.
              </p>
            </div>

            <div className="rounded-xl bg-brand-950 p-6 text-white">
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-brand-300">
                Pay into
              </p>
              <p className="mt-2 text-[15px] text-brand-50">
                Northgate Bank · Kano Central Stores Ltd
              </p>
              <p className="mt-1 font-mono text-[1.5rem] font-medium tracking-[0.06em] tabular-nums">
                012 345 6789
              </p>
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-[13px]">
                <span className="text-brand-100/80">Your reference</span>
                <span className="font-mono font-medium tabular-nums">
                  WD-2026-00318
                </span>
              </div>
            </div>
          </Reveal>
        </div>
      </Section>

      <CtaBand
        title="Running warehouses? Ask what SecureStore costs."
        body="SecureStore is licensed to each warehouse company that runs on it. Our team can tell you what it would cost for yours."
      />
    </>
  );
}
