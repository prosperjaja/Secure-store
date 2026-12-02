"use client";

import { MouseEvent, ReactNode, useRef } from "react";
import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";

import { Reveal } from "../reveal";
import { CountUp, EASE, usePlayOnView } from "../site-motion";
import { Container, SectionHeading } from "../ui";

/* Each card shows one part of the example receipt WR-2026-00142 at work. */

const Tick = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden className={clsx("shrink-0", className)}>
    <path
      d="M3.5 8.5l2.8 2.8L12.5 5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Lock = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden className={clsx("shrink-0", className)}>
    <path
      d="M5 7V5.5a3 3 0 0 1 6 0V7M4.5 7h7a1 1 0 0 1 1 1v4.5a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/* A card: the moment on top, what it means below. A soft light follows
   the pointer across it. */
const Card = ({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children: ReactNode;
}) => {
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--spot-x", `${e.clientX - box.left}px`);
    e.currentTarget.style.setProperty("--spot-y", `${e.clientY - box.top}px`);
  };
  return (
    <div
      onMouseMove={onMove}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition-shadow duration-300 hover:shadow-[0_28px_60px_-36px_rgba(6,36,30,0.35)]"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-500 group-hover:opacity-100 [background:radial-gradient(520px_circle_at_var(--spot-x,50%)_var(--spot-y,50%),rgba(23,112,90,0.07),transparent_45%)]"
      />
      <div
        aria-hidden
        className="flex min-h-64 flex-1 items-center justify-center border-b border-gray-100 bg-[linear-gradient(180deg,var(--color-gray-50),#fff)] px-5 py-8 sm:px-8"
      >
        {children}
      </div>
      <div className="px-6 pb-7 pt-6 sm:px-8">
        <h3 className="text-[17px] font-semibold text-gray-900">{title}</h3>
        <p className="mt-1.5 max-w-xl text-[15px] leading-[1.6] text-gray-600">
          {body}
        </p>
      </div>
    </div>
  );
};

const MEASURES = [
  { label: "Moisture", value: 12.8, max: 14 },
  { label: "Foreign matter", value: 0.9, max: 2 },
  { label: "Broken kernels", value: 2.1, max: 3 },
];

const Grading = () => {
  const ref = useRef<HTMLDivElement>(null);
  const play = usePlayOnView(ref);
  return (
    <div
      ref={ref}
      className="grid w-full max-w-[580px] items-center gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-10"
    >
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
        <p className="flex justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.06em] text-gray-500">
          <span>WR-2026-00142</span>
          <span>White maize</span>
        </p>
        <ul className="mt-4 flex flex-col gap-3.5">
          {MEASURES.map((m, k) => (
            <li key={m.label}>
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="text-gray-600">{m.label}</span>
                <span className="font-medium text-gray-900">
                  <CountUp to={m.value} decimals={1} suffix="%" play={play} delay={0.15 * k} />
                  <span className="font-normal text-gray-400"> / max {m.max}%</span>
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-100">
                <motion.div
                  className="h-full rounded-full bg-brand-500"
                  initial={false}
                  animate={{ width: play ? `${(m.value / m.max) * 100}%` : "0%" }}
                  transition={
                    play ? { duration: 1.1, delay: 0.15 * k, ease: EASE } : { duration: 0 }
                  }
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
      <motion.div
        className="flex flex-col items-center gap-2.5 text-center"
        initial={false}
        animate={play ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.85 }}
        transition={
          play
            ? { type: "spring", stiffness: 260, damping: 18, delay: 1 }
            : { duration: 0 }
        }
      >
        <span className="text-[12px] text-gray-500">Computed grade</span>
        <span className="site-heading text-[2.5rem] font-semibold leading-none text-gray-900">
          Grade 2
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-success-50 px-2.5 py-1 text-[12px] font-medium text-success-700 ring-1 ring-inset ring-success-200/70">
          <Tick className="size-3.5" />
          Within every limit
        </span>
      </motion.div>
    </div>
  );
};

const Split = () => {
  const ref = useRef<HTMLDivElement>(null);
  const play = usePlayOnView(ref);
  const bar = (delay: number) =>
    play ? { duration: 0.9, delay, ease: EASE } : { duration: 0 };
  return (
    <div
      ref={ref}
      className="w-full max-w-[340px] rounded-xl border border-gray-200 bg-white p-4 shadow-xs"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[12px] text-gray-500">WR-2026-00142</span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={play ? "lien" : "free"}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25, delay: play ? 0.8 : 0 }}
            className={clsx(
              "rounded-full px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset",
              play
                ? "bg-financed-50 text-financed-700 ring-financed-500/20"
                : "bg-success-50 text-success-700 ring-success-200/70",
            )}
          >
            {play ? "Part under lien" : "Active"}
          </motion.span>
        </AnimatePresence>
      </div>
      <p className="mt-3 text-[13px] font-medium text-gray-900">100 MT white maize</p>
      <div className="mt-2.5 flex h-3 overflow-hidden rounded-full bg-gray-100">
        <motion.div
          className="h-full bg-brand-500"
          initial={false}
          animate={{ width: play ? "75%" : "100%" }}
          transition={bar(0.3)}
        />
        <motion.div
          className="h-full bg-financed-500"
          initial={false}
          animate={{ width: play ? "25%" : "0%" }}
          transition={bar(0.3)}
        />
      </div>
      <motion.div
        className="mt-3 flex flex-wrap justify-between gap-x-4 gap-y-1 text-[12px] text-gray-600"
        initial={false}
        animate={{ opacity: play ? 1 : 0 }}
        transition={play ? { duration: 0.4, delay: 0.9 } : { duration: 0 }}
      >
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-brand-500" />
          75 MT free
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Lock className="size-3.5 text-financed-600" />
          25 MT under lien
        </span>
      </motion.div>
    </div>
  );
};

const SIDES = [
  { initials: "AB", name: "Amina Bello", role: "Owner", tone: "bg-gold-100 text-gold-700" },
  { initials: "HB", name: "Harvest Bank", role: "Lender", tone: "bg-financed-50 text-financed-700" },
];

const Valuation = () => {
  const ref = useRef<HTMLDivElement>(null);
  const play = usePlayOnView(ref);
  return (
    <div ref={ref} className="w-full max-w-[340px]">
      <p className="text-center font-mono text-[11.5px] text-gray-500">
        25 MT × ₦850,000 a tonne
      </p>
      <ul className="mt-3 flex flex-col gap-2">
        {SIDES.map((s) => (
          <li
            key={s.name}
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-3.5 py-3 shadow-xs"
          >
            <span
              className={clsx(
                "inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                s.tone,
              )}
            >
              {s.initials}
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[13px] font-medium text-gray-900">
                {s.name}
              </span>
              <span className="block text-[12px] text-gray-500">{s.role} sees</span>
            </span>
            <span className="shrink-0 text-[14.5px] font-semibold text-gray-900">
              <CountUp to={21_250_000} prefix="₦" play={play} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const HISTORY = [
  { date: "12 Sep", text: "100 MT deposited, Grade 2" },
  { date: "12 Sep", text: "Approved, receipt issued" },
  { date: "15 Sep", text: "25 MT pledged to Harvest Bank" },
  { date: "16 Sep", text: "Lien placed on 25 MT" },
];

const History = () => {
  const ref = useRef<HTMLOListElement>(null);
  const play = usePlayOnView(ref);
  return (
    <ol ref={ref} className="relative w-full max-w-[340px]">
      <span aria-hidden className="absolute bottom-3 left-[5px] top-3 w-px bg-gray-200" />
      {HISTORY.map((e, k) => (
        <motion.li
          key={e.text}
          className="relative flex gap-3 py-1.5 pl-7"
          initial={false}
          animate={play ? { opacity: 1, x: 0 } : { opacity: 0, x: -10 }}
          transition={
            play ? { duration: 0.5, delay: 0.2 + k * 0.28, ease: EASE } : { duration: 0 }
          }
        >
          <span
            className={clsx(
              "absolute left-0 top-[11px] size-[11px] rounded-full ring-2 ring-white",
              k === HISTORY.length - 1 ? "bg-brand-600" : "bg-gray-300",
            )}
          />
          <span className="w-12 shrink-0 font-mono text-[11.5px] leading-5 text-gray-400">
            {e.date}
          </span>
          <span className="text-[13px] leading-5 text-gray-700">{e.text}</span>
        </motion.li>
      ))}
    </ol>
  );
};

const Quote = () => {
  const ref = useRef<HTMLDivElement>(null);
  const play = usePlayOnView(ref);
  return (
    <div
      ref={ref}
      className="w-full max-w-[340px] rounded-xl border border-gray-200 bg-white p-4 shadow-xs"
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-gray-500">
        Withdrawal quote · 2 MT
      </p>
      <dl className="mt-2 divide-y divide-gray-100 text-[13px]">
        <div className="flex justify-between gap-3 py-2">
          <dt className="text-gray-600">Storage, the first 7 days free</dt>
          <dd className="font-medium text-gray-900">
            <CountUp to={12_500} prefix="₦" play={play} />
          </dd>
        </div>
        <div className="flex justify-between gap-3 py-2">
          <dt className="text-gray-600">Handling</dt>
          <dd className="font-medium text-gray-900">
            <CountUp to={10_000} prefix="₦" play={play} delay={0.15} />
          </dd>
        </div>
        <div className="flex items-end justify-between gap-3 pt-3">
          <dt className="font-medium text-gray-900">Total to pay</dt>
          <dd className="site-heading text-[1.5rem] font-semibold leading-none text-gray-900">
            <CountUp to={22_500} prefix="₦" play={play} delay={0.3} />
          </dd>
        </div>
      </dl>
    </div>
  );
};

export const ReceiptBento = () => (
  <section
    aria-label="The receipt"
    className="border-y border-gray-200/70 bg-gray-50 py-24 sm:py-32"
  >
    <Container>
      <Reveal>
        <SectionHeading
          eyebrow="The receipt"
          title="Everything a lender needs, on one live record."
          lead="A SecureStore receipt isn't a scan of a paper slip. The warehouse, the owner and the bank keep it current, and every change is added to its history."
        />
      </Reveal>
      <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        <Reveal className="md:col-span-2 lg:col-span-4">
          <Card
            title="Graded at the gate"
            body="Each delivery is measured on arrival and graded against the warehouse's own standards. Every measurement stays on the receipt."
          >
            <Grading />
          </Card>
        </Reveal>
        <Reveal delay={0.06} className="lg:col-span-2">
          <Card
            title="Pledge part, keep the rest"
            body="Pledge some of a receipt and it splits: the pledged part sits under the bank's lien, and the rest stays free to use."
          >
            <Split />
          </Card>
        </Reveal>
        <Reveal className="lg:col-span-2">
          <Card
            title="One figure for both sides"
            body="A pledge is valued at the day's reference price and the valuation is saved, so the owner and the bank see the same number."
          >
            <Valuation />
          </Card>
        </Reveal>
        <Reveal delay={0.06} className="lg:col-span-2">
          <Card
            title="A history that only grows"
            body="Every deposit, pledge, release and withdrawal is added to the record. Nothing is edited after the fact."
          >
            <History />
          </Card>
        </Reveal>
        <Reveal delay={0.12} className="lg:col-span-2">
          <Card
            title="The fee, before you commit"
            body="Storage is worked out before a withdrawal is confirmed. What you're quoted is what you pay."
          >
            <Quote />
          </Card>
        </Reveal>
      </div>
    </Container>
  </section>
);
