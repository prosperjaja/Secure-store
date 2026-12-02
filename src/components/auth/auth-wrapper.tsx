import React from "react";
import Link from "next/link";

import { AllBlueLogo, WhiteLogo } from "../shared/icons";
import { LedgerCard, PledgeCard, ReceiptCard } from "./illustrations";

interface AuthWrapperProps {
  /** Headline for the illustration panel (newlines are preserved). */
  description: string;
  form: React.ReactNode;
}

const POINTS = [
  "Receipts, pledges and liens on one shared record",
  "Deposits and withdrawals approved before stock moves",
  "One-time codes on lien decisions and protected transactions",
];

/** Small receipt-status chip that drifts up and down in the background. */
const FloatChip = ({
  children,
  className,
  dot,
  delay,
}: {
  children: React.ReactNode;
  className: string;
  dot: string;
  delay: string;
}) => (
  <span
    className={`animate-float absolute inline-flex items-center gap-2 rounded-full border border-gray-200/80 bg-white/90 px-3 py-1.5 text-xs font-medium text-gray-600 shadow-sm backdrop-blur ${className}`}
    style={{ animationDelay: delay }}
  >
    <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
    {children}
  </span>
);

/** Staggered entrance helper (CSS only; disabled for reduced motion). */
const rise = (i: number) => ({
  className: "animate-fade-up",
  style: { animationDelay: `${120 + i * 90}ms` },
});

/**
 * Two-pane auth layout: the form on white, and an animated deep-pine
 * product panel on large screens — drifting light, floating receipt
 * cards. The logo returns to the public landing page.
 */
export const AuthWrapper = ({ description, form }: AuthWrapperProps) => (
  <div className="flex min-h-[100dvh] w-full bg-white">
    <section className="relative flex flex-1 flex-col overflow-hidden bg-gradient-to-b from-white via-brand-25 to-white px-4 py-6 sm:px-8">
      {/* Quiet texture: a masked dot grid, one drifting glow and a few
          floating status chips — decoration only, well clear of the form. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-70 [background-image:radial-gradient(circle_at_1px_1px,var(--color-brand-100)_1px,transparent_0)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]"
      />
      <div
        aria-hidden
        className="animate-drift pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand-100/60 blur-3xl"
      />
      <div
        aria-hidden
        className="animate-drift pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-gold-100/50 blur-3xl [animation-delay:-7s]"
      />
      {/* Chips sit in the logo and footer bands, which a form of any
          height never reaches; the mid-left one only where the margin
          beside the form is wide enough to hold it. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden md:block">
        <FloatChip className="right-6 top-7" dot="bg-financed-500" delay="-2.5s">
          Lien placed · 25 MT
        </FloatChip>
        <FloatChip className="bottom-5 left-6" dot="bg-brand-500" delay="-4s">
          Maize · Grade 2
        </FloatChip>
        <FloatChip className="left-6 top-[44%] !hidden 2xl:!inline-flex" dot="bg-success-500" delay="0s">
          Receipt issued
        </FloatChip>
      </div>
      <Link
        href="/"
        aria-label="SecureStore home"
        className="relative self-start animate-fade-up"
      >
        <AllBlueLogo width="104" height="52" className="-my-1" />
      </Link>
      <div className="relative flex flex-1 items-center justify-center py-10">
        <div className="w-full animate-fade-up" style={{ animationDelay: "80ms" }}>
          {form}
        </div>
      </div>
      <p className="relative text-center text-xs text-gray-400">
        © {new Date().getFullYear()} SecureStore
      </p>
    </section>

    <aside className="relative hidden flex-1 flex-col justify-center overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 px-12 py-16 text-white lg:flex">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:22px_22px]"
      />
      <div
        aria-hidden
        className="animate-drift pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-brand-500/30 blur-3xl"
      />
      <div
        aria-hidden
        className="animate-drift pointer-events-none absolute -bottom-32 -left-24 h-[380px] w-[380px] rounded-full bg-gold-500/20 blur-3xl [animation-delay:-9s]"
      />

      <div className="relative mx-auto flex w-full max-w-[520px] flex-col gap-10">
        <div>
          <div {...rise(0)}>
            <WhiteLogo width="96" height="48" />
          </div>
          <h2
            {...rise(1)}
            className="animate-fade-up mt-6 whitespace-pre-line text-[2rem] font-semibold leading-tight tracking-tight"
          >
            {description}
          </h2>
          <ul className="mt-6 flex flex-col gap-3">
            {POINTS.map((p, i) => (
              <li
                key={p}
                {...rise(2 + i)}
                className="animate-fade-up flex items-start gap-3 text-[15px] text-brand-100/85"
              >
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-400" />
                {p}
              </li>
            ))}
          </ul>
        </div>

        <div
          className="animate-fade-up relative h-[500px]"
          style={rise(5).style}
        >
          <div className="animate-float absolute left-0 top-0">
            <LedgerCard className="rotate-[-3deg]" />
          </div>
          <div className="animate-float absolute right-0 top-[176px] z-10 [animation-delay:-2s]">
            <ReceiptCard status="financed" />
          </div>
          <div className="animate-float absolute bottom-0 -left-6 z-20 hidden [animation-delay:-4s] xl:block">
            <PledgeCard className="origin-bottom-left scale-90" />
          </div>
        </div>
      </div>
    </aside>
  </div>
);
