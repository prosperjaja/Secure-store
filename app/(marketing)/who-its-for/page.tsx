import type { Metadata } from "next";
import clsx from "clsx";

import { CtaBand } from "@/src/components/marketing/cta-band";
import { Reveal } from "@/src/components/marketing/reveal";
import {
  CheckList,
  Container,
  Eyebrow,
  PageHeader,
  ProductShot,
} from "@/src/components/marketing/ui";

export const metadata: Metadata = {
  title: "Who it's for",
  description:
    "SecureStore for depositors, warehouse companies and banks: a workspace for each, all working from the same warehouse receipts.",
};

const AUDIENCES = [
  {
    id: "depositors",
    label: "Depositors",
    title: "See what you own, and make it work.",
    who: "For farmers, traders and companies with commodity in store.",
    points: [
      "Every receipt with its grade, weight and what's free to use",
      "Pledge all or part of a receipt to a bank that lends at your warehouse",
      "Sell on the marketplace at a price you set",
      "Withdraw with the fee shown upfront, paid into your warehouse's account",
      "Follow every pledge, sale and withdrawal as it happens",
    ],
    note: "Your account comes from the warehouse that stores your commodity.",
    shot: {
      src: "/marketing/client-receipt.png",
      alt: "A depositor's receipt in SecureStore: quantity, grade, warehouse, who filed and approved it, storage terms, and buttons to request a release or pledge it",
    },
  },
  {
    id: "warehouses",
    label: "Warehouses",
    title: "Run the store on one clean record.",
    who: "For warehouse companies: the managers at the desk and the administrators who run the business.",
    points: [
      "Register clients and record deposits at the gate",
      "Grade every lot against your own commodity standards",
      "A second person approves deposits and withdrawals before stock moves",
      "Set storage fees, reference prices and the accounts clients pay into",
      "Decide which banks may lend at your warehouses",
    ],
    shot: {
      src: "/marketing/tenant-admin-dashboard.png",
      alt: "A warehouse company's dashboard: clients, stored commodity, stock under lien, and deposits and withdrawals waiting for approval",
    },
  },
  {
    id: "banks",
    label: "Banks",
    title: "Lend against collateral you can see.",
    who: "For banks and lenders financing stored commodity.",
    points: [
      "Ask to lend at the warehouses you want to work with",
      "See every pledge valued at the day's reference price before you decide",
      "Accept a pledge, and the lien holds the stock for you",
      "Release in full or in part as the loan is repaid",
      "Follow your exposure by commodity and by warehouse",
    ],
    shot: {
      src: "/marketing/financier-dashboard.png",
      alt: "A bank's dashboard: collateral under lien, pledges awaiting a decision and exposure by commodity",
    },
  },
];

export default function WhoItsFor() {
  return (
    <>
      <PageHeader
        eyebrow="Who it's for"
        title="A workspace for each side of the deal."
        lead="Depositors, warehouses and banks each see what they need to do their part, and all of them work from the same receipts."
      >
        <nav aria-label="On this page" className="mt-9 flex flex-wrap gap-2">
          {AUDIENCES.map((a) => (
            <a
              key={a.id}
              href={`#${a.id}`}
              className="rounded-lg px-3.5 py-2 text-[14px] font-medium text-gray-700 ring-1 ring-inset ring-gray-300 transition-colors hover:bg-gray-50 hover:text-gray-900"
            >
              {a.label}
            </a>
          ))}
        </nav>
      </PageHeader>

      {AUDIENCES.map((a, i) => (
        <section
          key={a.id}
          id={a.id}
          aria-label={a.label}
          className={clsx(
            "scroll-mt-20 py-20 sm:py-28",
            i % 2 === 1 && "border-y border-gray-200/70 bg-gray-50",
          )}
        >
          <Container className="grid items-center gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
            <Reveal className={clsx(i % 2 === 1 && "lg:order-2")}>
              <Eyebrow>{a.label}</Eyebrow>
              <h2 className="site-heading mt-3 text-balance text-[2rem] font-semibold leading-[1.1] text-gray-900 sm:text-[2.5rem]">
                {a.title}
              </h2>
              <p className="mt-4 text-[17px] leading-[1.65] text-gray-600">
                {a.who}
              </p>
              <CheckList className="mt-8" items={a.points} />
              {a.note && (
                <p className="mt-8 border-l-2 border-brand-200 pl-4 text-[14.5px] leading-relaxed text-gray-600">
                  {a.note}
                </p>
              )}
            </Reveal>
            <Reveal delay={0.08} className={clsx(i % 2 === 1 && "lg:order-1")}>
              <ProductShot
                src={a.shot.src}
                alt={a.shot.alt}
                sizes="(min-width: 1180px) 660px, 100vw"
              />
            </Reveal>
          </Container>
        </section>
      ))}

      <section aria-label="SecureStore's team" className="pt-20 sm:pt-24">
        <Container>
          <div className="grid gap-6 border-y border-gray-200 py-10 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-16">
            <h2 className="site-heading text-[1.5rem] font-semibold leading-tight text-gray-900">
              And the team that runs the platform.
            </h2>
            <p className="text-[16px] leading-[1.7] text-gray-600">
              SecureStore&apos;s own team brings warehouse companies and banks
              onto the platform and keeps the network healthy. It doesn&apos;t
              take over day-to-day work: approvals stay with each warehouse
              company, and lending decisions with each bank. It steps in on a
              lien only in exceptional cases, such as a court order.
            </p>
          </div>
        </Container>
      </section>

      <CtaBand spaced />
    </>
  );
}
