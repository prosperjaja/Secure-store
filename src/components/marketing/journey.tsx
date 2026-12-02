"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";

import { LedgerLine, ReceiptCard, ReceiptTone } from "./receipt-card";

/*
 * One lot of maize, from the gate to the bank. The step nearest the middle
 * of the screen drives the receipt beside it, so the reader watches the
 * same record change. An example: the people, prices and dates are made up.
 */

const LEDGER: LedgerLine[] = [
  { date: "12 Sep", text: "100 MT deposited, graded Grade 2", by: "Musa Ibrahim" },
  { date: "12 Sep", text: "Approved, receipt issued", by: "Tolu Adeyemi" },
  { date: "15 Sep", text: "25 MT pledged at ₦21,250,000", by: "Amina Bello" },
  { date: "16 Sep", text: "Pledge accepted, lien placed", by: "Harvest Bank" },
  { date: "3 Dec", text: "Loan repaid, lien released", by: "Harvest Bank" },
];

const STEPS: {
  title: string;
  who: string;
  body: string;
  status: { label: string; tone: ReceiptTone };
  free: number;
  pending?: number;
  liened?: number;
}[] = [
  {
    title: "Weighed and graded at the gate",
    who: "Musa Ibrahim, warehouse manager",
    body: "The warehouse records the delivery and measures it: moisture, foreign matter, broken kernels. SecureStore works out the grade against the warehouse's own standards.",
    status: { label: "Awaiting approval", tone: "warning" },
    free: 0,
  },
  {
    title: "Approved by a second person",
    who: "Tolu Adeyemi, warehouse administrator",
    body: "Someone other than the person who recorded the deposit checks it and approves it. Only then does the receipt go live for its owner.",
    status: { label: "Active", tone: "success" },
    free: 100,
  },
  {
    title: "Pledged to a bank",
    who: "Amina Bello, depositor",
    body: "Amina pledges 25 of her 100 tonnes to a bank that lends at her warehouse. It's valued at that day's reference price, so both sides see the same figure.",
    status: { label: "Pledge pending", tone: "warning" },
    free: 75,
    pending: 25,
  },
  {
    title: "Held under a lien",
    who: "Harvest Bank, financier",
    body: "The bank accepts the pledge. Those 25 tonnes can't be withdrawn, sold or pledged again until the bank releases them.",
    status: { label: "Part under lien", tone: "financed" },
    free: 75,
    liened: 25,
  },
  {
    title: "Released, then sold or collected",
    who: "Amina Bello, depositor",
    body: "When the loan is repaid, the bank releases the lien. Amina can list the receipt for sale at her own price, or pay storage and collect her maize.",
    status: { label: "Active", tone: "success" },
    free: 100,
  },
];

const receiptAt = (step: number) => {
  const s = STEPS[step];
  return (
    <ReceiptCard
      status={s.status}
      free={s.free}
      pending={s.pending}
      liened={s.liened}
      ledger={LEDGER.slice(0, step + 1).reverse()}
    />
  );
};

export const Journey = () => {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setActive(Number((e.target as HTMLElement).dataset.step));
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-20">
      <ol className="flex flex-col">
        {STEPS.map((s, i) => {
          const on = active === i;
          return (
            <li
              key={s.title}
              ref={(el) => {
                refs.current[i] = el;
              }}
              data-step={i}
              className={clsx(
                "border-t border-gray-200 py-8 transition-opacity duration-500 first:border-t-0 first:pt-0 sm:py-10 lg:min-h-[17rem]",
                !on && "lg:opacity-45",
              )}
            >
              <p className="font-mono text-[13px] text-brand-700">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h3 className="site-heading mt-3 text-[1.5rem] font-semibold leading-tight text-gray-900">
                {s.title}
              </h3>
              <p className="mt-2 text-[14px] text-gray-500">{s.who}</p>
              <p className="mt-4 max-w-xl text-[16px] leading-[1.7] text-gray-600">
                {s.body}
              </p>
              {/* Phones: the receipt after this step, in brief. */}
              <p className="mt-5 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-gray-50 px-3 py-2 text-[13px] text-gray-600 ring-1 ring-inset ring-gray-200 lg:hidden">
                <span className="font-mono text-[12px] text-gray-500">
                  WR-2026-00142
                </span>
                <span aria-hidden>·</span>
                <span className="font-medium text-gray-900">{s.status.label}</span>
                {s.free > 0 && <span>· {s.free} MT free</span>}
                {s.pending ? <span>· {s.pending} MT pending</span> : null}
                {s.liened ? <span>· {s.liened} MT under lien</span> : null}
              </p>
            </li>
          );
        })}
      </ol>

      <div className="hidden lg:block" aria-hidden>
        <div className="sticky top-28">
          {receiptAt(active)}
          <p className="mt-4 text-[13px] text-gray-500">
            Amina, the warehouse and the bank all see this receipt, and every
            change to it, as it happens.
          </p>
        </div>
      </div>
    </div>
  );
};
