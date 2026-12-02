import type { Metadata } from "next";

import { CtaBand } from "@/src/components/marketing/cta-band";
import { Reveal } from "@/src/components/marketing/reveal";
import { ArrowLink, PageHeader, Section } from "@/src/components/marketing/ui";

export const metadata: Metadata = {
  title: "Security",
  description:
    "SecureStore is built so that stored commodity, and the money around it, moves only with the right approvals, and every change leaves a trace.",
};

/* What people can rely on, said plainly. How the safeguards work stays
   off the public site: it would only help someone looking for a way in. */
const PRINCIPLES = [
  {
    title: "Nothing moves on one person's word",
    body: "Deposits and withdrawals are checked and approved by a second person before any stock moves.",
  },
  {
    title: "Liens that hold",
    body: "Stock under a bank's lien can't be withdrawn, sold or pledged again until the bank releases it.",
  },
  {
    title: "A record that can't be rewritten",
    body: "Every deposit, pledge, release and withdrawal is added to the receipt's history. Nothing is edited after the fact.",
  },
  {
    title: "Each person sees only their part",
    body: "Depositors, warehouses and banks each see what their role needs, and nothing more.",
  },
];

export default function Security() {
  return (
    <>
      <PageHeader
        eyebrow="Security"
        title="Controls that hold up when money moves."
        lead="Collateral only works if everyone can trust the record. SecureStore is built so that stock and money move only with the right approvals, and every change leaves a trace."
      />

      <Section label="What you can rely on">
        <dl className="grid gap-x-16 sm:grid-cols-2">
          {PRINCIPLES.map((p, i) => (
            <Reveal
              key={p.title}
              delay={(i % 2) * 0.05}
              className="border-t border-gray-200 py-8"
            >
              <dt className="site-heading text-[1.375rem] font-semibold text-gray-900">
                {p.title}
              </dt>
              <dd className="mt-3 max-w-md text-[16px] leading-[1.7] text-gray-600">
                {p.body}
              </dd>
            </Reveal>
          ))}
        </dl>
        <ArrowLink href="/contact" className="mt-10">
          Questions about security? Talk to our team
        </ArrowLink>
      </Section>

      <CtaBand />
    </>
  );
}
