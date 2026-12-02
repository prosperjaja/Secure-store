"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import {
  MotionValue,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

import { Reveal } from "../reveal";
import { ArrowLink, Container, SectionHeading } from "../ui";

const STEPS = [
  {
    title: "Deposited and graded",
    body: "The warehouse weighs each delivery and grades it against its own standards.",
  },
  {
    title: "Approved, then issued",
    body: "A second person checks the deposit before the owner's receipt goes live.",
  },
  {
    title: "Pledged to a bank",
    body: "The owner offers part or all of it as security, valued at the day's price.",
  },
  {
    title: "Held under a lien",
    body: "Once the bank accepts, that stock stays put until the bank releases it.",
  },
  {
    title: "Sold or collected",
    body: "Released stock can be sold on the marketplace or collected from the store.",
  },
];

const LAST = STEPS.length - 1;

/** The step a point on the line has reached. */
const stepAt = (progress: number) => Math.floor(progress * LAST + 0.02);

/** The line from one step to the next, filling with the scroll. */
const Segment = ({ progress, k }: { progress: MotionValue<number>; k: number }) => {
  const fill = useTransform(progress, [k / LAST, (k + 1) / LAST], [0, 1]);
  return (
    <span
      aria-hidden
      className="absolute bottom-0 left-5 top-11 w-px bg-gray-200 lg:bottom-auto lg:left-12 lg:right-2 lg:top-5 lg:h-px lg:w-auto"
    >
      <motion.span
        className="absolute inset-0 origin-top bg-brand-600 lg:hidden"
        style={{ scaleY: fill }}
      />
      <motion.span
        className="absolute inset-0 hidden origin-left bg-brand-600 lg:block"
        style={{ scaleX: fill }}
      />
    </span>
  );
};

export const Steps = () => {
  const ref = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.8", "end 0.55"],
  });
  const done = useMotionValue(1);
  const progress = reduce ? done : scrollYProgress;

  // The steps the line has reached light up.
  const [reached, setReached] = useState(0);
  useMotionValueEvent(progress, "change", (v) => setReached(stepAt(v)));
  useEffect(() => setReached(stepAt(progress.get())), [progress]);

  return (
    <section aria-label="How it works" className="py-24 sm:py-32">
      <Container>
        <Reveal className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow="How it works"
            title="From the warehouse gate to the bank."
          />
          <ArrowLink href="/how-it-works" className="shrink-0">
            See the full journey
          </ArrowLink>
        </Reveal>

        <ol ref={ref} className="mt-16 grid lg:grid-cols-5">
          {STEPS.map((s, k) => {
            const on = k <= reached;
            return (
              <li key={s.title} className="relative pb-10 pl-16 last:pb-0 lg:pb-0 lg:pl-0 lg:pr-8">
                {k < LAST && <Segment progress={progress} k={k} />}
                <span
                  className={clsx(
                    "absolute left-0 top-0 z-10 inline-flex size-10 items-center justify-center rounded-full font-mono text-[13px] ring-1 ring-inset transition-[background-color,color,box-shadow] duration-500 lg:static",
                    on
                      ? "bg-brand-600 text-white shadow-[0_0_0_6px_rgba(23,112,90,0.12)] ring-brand-600"
                      : "bg-white text-gray-500 ring-gray-300",
                  )}
                >
                  {String(k + 1).padStart(2, "0")}
                </span>
                <h3
                  className={clsx(
                    "pt-2 text-[17px] font-semibold transition-colors duration-500 lg:pt-6",
                    on ? "text-gray-900" : "text-gray-400",
                  )}
                >
                  {s.title}
                </h3>
                <p className="mt-2 text-[15px] leading-[1.6] text-gray-600">{s.body}</p>
              </li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
};
