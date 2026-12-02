"use client";

import { useRef } from "react";
import { motion } from "framer-motion";

import { Reveal } from "../reveal";
import { EASE, usePlayOnView } from "../site-motion";
import { ArrowLink, Container, SectionHeading } from "../ui";

/* Plain assurances only: how the safeguards work stays off the site. */
const ASSURANCES = [
  {
    title: "Nothing moves on one person's word",
    body: "A second person approves every deposit and withdrawal before stock moves.",
    // Two ticks: one person records, another approves.
    paths: ["M3.5 12.5l3.5 3.5 7-7.5", "M10.5 16.5l1 1 9-9.5"],
  },
  {
    title: "Liens that hold",
    body: "Stock under a bank's lien can't be withdrawn, sold or pledged again until the bank releases it.",
    paths: [
      "M7.5 11V8a4.5 4.5 0 0 1 9 0v3",
      "M6 11h12a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.5-1.5v-6A1.5 1.5 0 0 1 6 11z",
      "M12 14.5v2.5",
    ],
  },
  {
    title: "A record that can't be rewritten",
    body: "Every change is added to the receipt's history. Nothing is edited after the fact.",
    paths: ["M4.5 6h15", "M4.5 10.5h15", "M4.5 15h8", "M17 13.5v6", "M14 16.5h6"],
  },
];

export const SecurityBand = () => {
  const ref = useRef<HTMLDivElement>(null);
  const play = usePlayOnView(ref);

  return (
    <section
      aria-label="Security"
      data-header="dark"
      className="relative overflow-hidden bg-brand-950 py-24 text-white sm:py-32"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:linear-gradient(to_right,rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-position:center_top] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_60%_80%_at_85%_0%,#000_20%,transparent_100%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(42,138,112,0.3),transparent)]"
      />
      <Container className="relative">
        <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            tone="light"
            eyebrow="Security"
            title="Controls that hold up when money moves."
            lead="Collateral only works if everyone can trust the record. So stock and money move only with the right approvals, and every change leaves a trace."
          />
          <ArrowLink href="/security" tone="light" className="shrink-0">
            More on security
          </ArrowLink>
        </Reveal>

        <div ref={ref} className="mt-14 grid gap-4 md:grid-cols-3">
          {ASSURANCES.map((a, k) => (
            <div
              key={a.title}
              className="rounded-2xl bg-white/[0.04] p-7 ring-1 ring-inset ring-white/10 transition-colors duration-300 hover:bg-white/[0.07]"
            >
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-brand-400/10 ring-1 ring-inset ring-brand-300/20">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden
                  className="size-6 text-brand-300"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {a.paths.map((d, j) => (
                    <motion.path
                      key={d}
                      d={d}
                      initial={false}
                      animate={{ pathLength: play ? 1 : 0, opacity: play ? 1 : 0 }}
                      transition={
                        play
                          ? { duration: 0.8, delay: 0.25 * k + 0.15 * j, ease: EASE }
                          : { duration: 0 }
                      }
                    />
                  ))}
                </svg>
              </span>
              <h3 className="mt-6 text-[18px] font-semibold text-white">{a.title}</h3>
              <p className="mt-2 text-[15px] leading-[1.65] text-brand-100/70">{a.body}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
};
