"use client";

import Image from "next/image";
import Link from "next/link";
import { ReactNode, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

import { EASE } from "../site-motion";
import { Arrow, Container } from "../ui";

/*
 * What a receipt makes stored commodity, and the moment in the product
 * that shows it. The headline's last word and the activity card move
 * together, one beat at a time. The activity is example data.
 */
const BEATS = [
  {
    word: "bankable.",
    tone: "bg-financed-500",
    title: "Pledge accepted",
    detail: "Harvest Bank · 25 MT under lien · ₦21,250,000",
  },
  {
    word: "tradable.",
    tone: "bg-gold-400",
    title: "Listing sold",
    detail: "40 MT sorghum · a new receipt for the buyer",
  },
  {
    word: "verifiable.",
    tone: "bg-brand-400",
    title: "Deposit approved",
    detail: "WR-2026-00142 · 100 MT white maize · Grade 2",
  },
] as const;

const BEAT_MS = 3800;
const GRID = 64;

/* Light along the grid lines, each on its own line and pace. The lines
   are counted from the centre, and kept clear of the text column. */
const BEAMS = [
  { axis: "y", line: -7, seconds: 8, delay: -1.5, gold: false },
  { axis: "y", line: 7, seconds: 9, delay: -3.5, gold: true },
  { axis: "y", line: -10, seconds: 11, delay: -8, gold: false },
  { axis: "y", line: 10, seconds: 10, delay: -6, gold: false },
  { axis: "x", line: 2, seconds: 12, delay: -4, gold: false },
  { axis: "x", line: 10, seconds: 15, delay: -10, gold: true },
] as const;

const Backdrop = () => (
  <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
    <div className="absolute left-1/2 top-0 h-[760px] w-[1280px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(42,138,112,0.38),transparent)]" />
    <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_72%_62%_at_50%_0%,#000_30%,transparent_100%)]">
      <div className="absolute inset-0 [background-image:linear-gradient(to_right,rgba(255,255,255,0.055)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.055)_1px,transparent_1px)] [background-position:center_top] [background-size:64px_64px]" />
      {BEAMS.map((b, k) => (
        <span
          key={k}
          className={clsx(
            "site-beam absolute from-transparent to-transparent",
            b.axis === "y"
              ? "top-0 h-40 w-px bg-gradient-to-b"
              : "left-0 h-px w-60 bg-gradient-to-r",
            b.gold ? "via-gold-200" : "via-brand-300",
          )}
          style={
            b.axis === "y"
              ? {
                  left: `calc(50% - ${GRID / 2}px + ${b.line * GRID}px)`,
                  animation: `site-beam-y ${b.seconds}s linear ${b.delay}s infinite`,
                }
              : {
                  top: `${b.line * GRID}px`,
                  animation: `site-beam-x ${b.seconds}s linear ${b.delay}s infinite`,
                }
          }
        />
      ))}
    </div>
  </div>
);

/** A word that blurs up into place on load. */
const Rise = ({ delay, children }: { delay: number; children: ReactNode }) => (
  <span className="site-rise inline-block" style={{ animationDelay: `${delay}ms` }}>
    {children}
  </span>
);

/**
 * The headline's last word. Each word is laid out unseen to size the slot,
 * so the line glides to its new width instead of jumping.
 */
const RotatingWord = ({ beat }: { beat: number }) => {
  const measure = useRef<HTMLSpanElement>(null);
  const [widths, setWidths] = useState<number[] | null>(null);

  useEffect(() => {
    const box = measure.current;
    if (!box) return;
    const words = Array.from(box.children) as HTMLElement[];
    // Re-read when the web font swaps in and the words change size.
    const read = () =>
      setWidths(words.map((w) => w.getBoundingClientRect().width));
    read();
    const ro = new ResizeObserver(read);
    words.forEach((w) => ro.observe(w));
    return () => ro.disconnect();
  }, []);

  const word = BEATS[beat].word;
  return (
    <motion.span
      className="relative inline-block text-left"
      initial={false}
      animate={widths ? { width: widths[beat] } : undefined}
      transition={{ duration: 0.7, ease: EASE }}
    >
      <span
        ref={measure}
        aria-hidden
        className="invisible absolute left-0 top-0 whitespace-nowrap"
      >
        {BEATS.map((b) => (
          <span key={b.word} className="absolute left-0 top-0">
            {b.word}
          </span>
        ))}
      </span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={word}
          className="inline-block whitespace-nowrap text-brand-300"
          initial={{ opacity: 0, y: "0.3em", filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: "-0.3em", filter: "blur(10px)" }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          {word}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
};

const AGO = ["Just now", "4 min ago", "9 min ago"];

/** What just happened on the record, newest on top. */
const LiveActivity = ({ tick }: { tick: number }) => (
  <div
    aria-hidden
    className="absolute -right-8 top-14 z-10 hidden w-[310px] text-left lg:block"
  >
    <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-brand-950/85 px-2.5 py-1 text-[12px] font-medium text-white/85 ring-1 ring-inset ring-white/10 backdrop-blur-md">
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-300 opacity-60 motion-reduce:hidden" />
        <span className="relative inline-flex size-2 rounded-full bg-brand-300" />
      </span>
      Live activity
    </p>
    <ul className="flex flex-col gap-2">
      <AnimatePresence initial={false} mode="popLayout">
        {[tick, tick - 1, tick - 2].map((t, depth) => {
          const beat = BEATS[((t % BEATS.length) + BEATS.length) % BEATS.length];
          return (
            <motion.li
              key={t}
              layout
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 - depth * 0.025 }}
              exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.25 } }}
              transition={{ type: "spring", stiffness: 340, damping: 30 }}
              className="rounded-xl border border-white/10 bg-brand-950/90 p-3 shadow-[0_24px_48px_-24px_rgba(0,0,0,0.75)] backdrop-blur-md"
            >
              {/* Older news fades back; the card itself stays solid. */}
              <span
                className={clsx(
                  "flex items-start gap-3 transition-opacity duration-500",
                  depth === 1 && "opacity-70",
                  depth === 2 && "opacity-45",
                )}
              >
                <span className={clsx("mt-[5px] size-2 shrink-0 rounded-full", beat.tone)} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="text-[13px] font-medium text-white">
                      {beat.title}
                    </span>
                    <span className="shrink-0 text-[11px] text-white/40">
                      {AGO[depth]}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-brand-100/70">
                    {beat.detail}
                  </span>
                </span>
              </span>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  </div>
);

/** The app itself, leaning back, and straightening as the page scrolls. */
const Stage = ({ tick }: { tick: number }) => {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const rotateX = useTransform(scrollY, [0, 640], [16, 0]);
  const scale = useTransform(scrollY, [0, 640], [0.93, 1]);
  const y = useTransform(scrollY, [0, 640], [0, -32]);

  return (
    <div
      className="site-fade-up relative mt-14 w-full [perspective:1800px] sm:mt-16"
      style={{ animationDelay: "650ms" }}
    >
      <motion.div
        style={reduce ? undefined : { rotateX, scale, y }}
        className="relative rounded-[20px] bg-white/[0.05] p-1.5 shadow-[0_60px_140px_-50px_rgba(0,0,0,0.9)] ring-1 ring-inset ring-white/10 [mask-image:linear-gradient(to_bottom,#000_45%,transparent_96%)] sm:p-2"
      >
        <Image
          src="/marketing/client-dashboard.png"
          alt="A depositor's dashboard in SecureStore: stored volume, receipts, pledges, liens and recent activity"
          width={2880}
          height={1800}
          sizes="(min-width: 1180px) 1116px, 100vw"
          priority
          className="h-auto w-full rounded-[13px]"
        />
      </motion.div>
      <LiveActivity tick={tick} />
    </div>
  );
};

export const Hero = () => {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.2 });
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(0);

  // One beat every few seconds, only while the hero is on screen.
  useEffect(() => {
    if (reduce || !inView) return;
    const id = window.setInterval(() => setTick((t) => t + 1), BEAT_MS);
    return () => window.clearInterval(id);
  }, [reduce, inView]);

  return (
    <section
      ref={ref}
      data-header="dark"
      aria-label="Introduction"
      className="relative -mt-16 overflow-hidden bg-brand-950 pt-16 text-white"
    >
      <Backdrop />
      <Container className="relative flex min-h-[calc(100dvh-4rem)] flex-col items-center pt-[clamp(3rem,11vh,8rem)] text-center">
        <Link
          href="/how-it-works"
          className="site-fade-up group inline-flex max-w-full items-center gap-2.5 rounded-full bg-white/[0.06] py-1 pl-1 pr-3.5 text-[13px] text-brand-100 ring-1 ring-inset ring-white/[0.12] backdrop-blur transition-colors hover:bg-white/10"
        >
          <span className="shrink-0 rounded-full bg-brand-400/20 px-2.5 py-0.5 text-[12px] font-medium text-brand-200">
            Warehouse receipts
          </span>
          <span className="whitespace-nowrap max-[379px]:hidden">
            From the gate to the bank
          </span>
          <Arrow className="size-3.5 text-brand-200" />
        </Link>

        <h1 className="site-display mt-8 text-[clamp(1.875rem,9.6vw,5.75rem)] font-semibold leading-[1.02] text-white">
          <span className="block">
            <Rise delay={80}>Stored</Rise> <Rise delay={160}>commodity,</Rise>
          </span>
          <span className="block whitespace-nowrap">
            <Rise delay={240}>made</Rise>{" "}
            <Rise delay={320}>
              <RotatingWord beat={tick % BEATS.length} />
            </Rise>
          </span>
        </h1>

        <p
          className="site-fade-up mt-7 max-w-[40rem] text-pretty text-[17px] leading-[1.65] text-brand-100/75 sm:text-[19px]"
          style={{ animationDelay: "420ms" }}
        >
          Every lot in the warehouse gets a graded, verified digital receipt.
          Its owner can pledge it, sell it or collect it, and banks lend
          against it on the same live record.
        </p>

        <div
          className="site-fade-up mt-10 flex flex-wrap items-center justify-center gap-3"
          style={{ animationDelay: "520ms" }}
        >
          <Link
            href="/contact"
            className="group inline-flex h-12 items-center gap-2 rounded-lg bg-white px-5 text-[15px] font-medium text-brand-950 shadow-[0_12px_32px_-12px_rgba(127,197,175,0.55)] transition-colors hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Talk to our team
            <Arrow />
          </Link>
          <Link
            href="/how-it-works"
            className="inline-flex h-12 items-center rounded-lg px-5 text-[15px] font-medium text-white ring-1 ring-inset ring-white/20 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            See how it works
          </Link>
        </div>

        <Stage tick={tick} />
      </Container>
    </section>
  );
};
