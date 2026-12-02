"use client";

import Image from "next/image";
import Link from "next/link";
import { KeyboardEvent, useRef, useState } from "react";
import clsx from "clsx";
import { useInView, useReducedMotion } from "framer-motion";

import { Reveal } from "../reveal";
import { Arrow, Check, Container, SectionHeading } from "../ui";

const AUDIENCES = [
  {
    id: "depositors",
    label: "Depositors",
    who: "Farmers, traders and companies",
    title: "See what you own, and make it work.",
    points: [
      "Every receipt with its grade, weight and what's free to use",
      "Pledge all or part of it to a bank that lends at your warehouse",
      "Sell on the marketplace at a price you set",
      "Withdraw with the fee shown before you confirm",
    ],
    shot: {
      src: "/marketing/client-receipt.png",
      alt: "A depositor's receipt in SecureStore, with its quantity, grade, warehouse and storage terms",
    },
  },
  {
    id: "warehouses",
    label: "Warehouses",
    who: "Warehouse companies",
    title: "Run the store on one clean record.",
    points: [
      "Register clients and record deposits at the gate",
      "Grade every lot against your own standards",
      "A second person approves before stock moves",
      "Set storage fees, reference prices and payment accounts",
    ],
    shot: {
      src: "/marketing/tenant-admin-dashboard.png",
      alt: "A warehouse company's dashboard: clients, stored commodity and approvals waiting",
    },
  },
  {
    id: "banks",
    label: "Banks",
    who: "Banks and lenders",
    title: "Lend against collateral you can see.",
    points: [
      "Choose the warehouses you lend at",
      "See every pledge valued before you decide",
      "Accept, and your lien holds the stock for you",
      "Release in full or in part as loans are repaid",
    ],
    shot: {
      src: "/marketing/financier-dashboard.png",
      alt: "A bank's dashboard: collateral under lien, pledges awaiting a decision and exposure by commodity",
    },
  },
];

const TAB_MS = 7000;

/**
 * One tab per side of the deal. The tabs take turns on their own while the
 * section is on screen, until the visitor points at it or picks one.
 */
export const AudienceTabs = () => {
  const ref = useRef<HTMLElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const inView = useInView(ref, { amount: 0.35 });
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  // Restarts the progress bar when a tab is picked again.
  const [round, setRound] = useState(0);
  const [held, setHeld] = useState(false);
  const running = !reduce && inView && !held;

  const select = (k: number, focus = false) => {
    setActive(k);
    setRound((r) => r + 1);
    if (focus) tabs.current[k]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const n = AUDIENCES.length;
    const next =
      e.key === "ArrowRight"
        ? (active + 1) % n
        : e.key === "ArrowLeft"
          ? (active - 1 + n) % n
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : null;
    if (next === null) return;
    e.preventDefault();
    select(next, true);
  };

  return (
    <section
      ref={ref}
      aria-label="Who it's for"
      className="py-24 sm:py-32"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setHeld(false);
        }
      }}
    >
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="Who it's for"
            title="One record for every side of the deal."
            lead="Depositors, warehouses and banks each get a workspace built for what they do. All of them look at the same receipts."
          />
        </Reveal>

        <div role="tablist" aria-label="Who it's for" className="mt-14 grid grid-cols-3">
          {AUDIENCES.map((a, k) => {
            const on = k === active;
            return (
              <button
                key={a.id}
                ref={(el) => {
                  tabs.current[k] = el;
                }}
                type="button"
                role="tab"
                id={`audience-tab-${a.id}`}
                aria-selected={on}
                aria-controls={`audience-panel-${a.id}`}
                tabIndex={on ? 0 : -1}
                onClick={() => select(k)}
                onKeyDown={onKeyDown}
                className="group relative py-5 pr-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-gray-200" />
                {on && (
                  <span
                    key={round}
                    aria-hidden
                    className="absolute inset-x-0 -top-px h-0.5 origin-left bg-brand-600"
                    style={
                      reduce
                        ? undefined
                        : {
                            animation: `site-progress ${TAB_MS}ms linear both`,
                            animationPlayState: running ? "running" : "paused",
                          }
                    }
                    onAnimationEnd={() => select((k + 1) % AUDIENCES.length)}
                  />
                )}
                <span
                  className={clsx(
                    "block text-[15px] font-semibold transition-colors sm:text-[17px]",
                    on ? "text-gray-900" : "text-gray-400 group-hover:text-gray-700",
                  )}
                >
                  {a.label}
                </span>
                <span
                  className={clsx(
                    "mt-1 hidden text-[14px] transition-colors md:block",
                    on ? "text-gray-600" : "text-gray-400",
                  )}
                >
                  {a.who}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-10 grid items-center gap-12 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-16">
          <div className="grid">
            {AUDIENCES.map((a, k) => {
              const on = k === active;
              return (
                <div
                  key={a.id}
                  id={`audience-panel-${a.id}`}
                  role="tabpanel"
                  aria-labelledby={`audience-tab-${a.id}`}
                  aria-hidden={!on}
                  inert={!on}
                  className={clsx(
                    "col-start-1 row-start-1 transition-[opacity,transform] duration-500 ease-out",
                    on ? "translate-y-0 opacity-100 delay-100" : "translate-y-2 opacity-0",
                  )}
                >
                  <h3 className="site-heading text-balance text-[1.75rem] font-semibold leading-[1.15] text-gray-900 sm:text-[2rem]">
                    {a.title}
                  </h3>
                  <ul className="mt-7 flex flex-col gap-3.5">
                    {a.points.map((p) => (
                      <li
                        key={p}
                        className="flex items-start gap-3 text-[16px] leading-[1.6] text-gray-700"
                      >
                        <Check className="mt-[3px]" />
                        {p}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={`/who-its-for#${a.id}`}
                    className="group mt-8 inline-flex items-center gap-1.5 text-[15px] font-medium text-brand-700 hover:text-brand-900"
                  >
                    More for {a.label.toLowerCase()}
                    <Arrow />
                  </Link>
                </div>
              );
            })}
          </div>

          <div className="rounded-[18px] bg-gray-100 p-1.5 shadow-[0_40px_80px_-48px_rgba(6,36,30,0.45)] ring-1 ring-gray-200/80 sm:p-2">
            <div className="relative overflow-hidden rounded-[12px] ring-1 ring-black/[0.06]">
              {AUDIENCES.map((a, k) => (
                <Image
                  key={a.id}
                  src={a.shot.src}
                  alt={k === active ? a.shot.alt : ""}
                  aria-hidden={k !== active}
                  width={2880}
                  height={1800}
                  sizes="(min-width: 1180px) 680px, 100vw"
                  className={clsx(
                    "h-auto w-full transition-[opacity,transform] duration-700 ease-out",
                    k === 0 ? "relative" : "absolute inset-0",
                    k === active ? "scale-100 opacity-100" : "scale-[1.02] opacity-0",
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
};
