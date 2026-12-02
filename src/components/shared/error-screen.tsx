"use client";

import clsx from "clsx";
import { Copy, TickCircle } from "iconsax-reactjs";
import { ReactNode, useState } from "react";

import { gray, semantic } from "../ui/tokens";

/** The support reference, with a copy button (support asks for it). */
const ReferenceChip = ({ value }: { value: string }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // No clipboard (an old browser or a locked-down frame): the text is
      // still selectable.
    }
  };
  return (
    <div className="mt-8 flex max-w-full flex-col items-center gap-1.5">
      <span className="text-xs text-gray-500">
        If you contact support, quote this reference
      </span>
      <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-gray-200 bg-white/90 py-1 pl-3 pr-1 shadow-xs backdrop-blur">
        <code className="truncate font-mono text-xs text-gray-700 select-all">
          {value}
        </code>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? "Copied" : "Copy reference"}
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          {copied ? (
            <TickCircle size={14} color={semantic.success[700]} variant="Bold" />
          ) : (
            <Copy size={14} color={gray[500]} />
          )}
        </button>
      </span>
    </div>
  );
};

interface ErrorScreenProps {
  /** A large, faint code behind the title, such as "404". */
  code?: string;
  icon: ReactNode;
  tone?: "brand" | "danger";
  title: string;
  description: string;
  actions: ReactNode;
  reference?: string | null;
  className?: string;
}

/**
 * Where a page that can't show sends its reader: what happened in plain
 * words, the way out, and (for failures) a reference support can trace.
 * Decoration is clipped to the screen and holds still for reduced motion.
 */
export const ErrorScreen = ({
  code,
  icon,
  tone = "brand",
  title,
  description,
  actions,
  reference,
  className,
}: ErrorScreenProps) => (
  <div
    className={clsx(
      "relative isolate flex flex-1 items-center justify-center overflow-hidden px-4 py-16",
      className,
    )}
  >
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 opacity-70 [background-image:radial-gradient(circle_at_1px_1px,var(--color-brand-100)_1px,transparent_0)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_at_center,black_15%,transparent_65%)]"
    />
    <div
      aria-hidden
      className={clsx(
        "animate-drift pointer-events-none absolute left-[calc(50%-14rem)] top-[calc(50%-16rem)] -z-10 h-80 w-80 rounded-full blur-3xl",
        tone === "danger" ? "bg-danger-50/80" : "bg-brand-100/60",
      )}
    />
    <div
      aria-hidden
      className="animate-drift pointer-events-none absolute left-[calc(50%-2rem)] top-[calc(50%-4rem)] -z-10 h-72 w-72 rounded-full bg-gold-100/50 blur-3xl [animation-delay:-8s]"
    />

    <div className="animate-fade-up flex w-full max-w-[460px] flex-col items-center text-center">
      {code && (
        <span
          aria-hidden
          className="mb-2 select-none text-[88px] font-semibold leading-none tracking-tighter text-brand-900/10 tabular-nums"
        >
          {code}
        </span>
      )}
      <span
        className={clsx(
          "inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm ring-1",
          tone === "danger" ? "ring-danger-100" : "ring-gray-200/80",
        )}
      >
        {icon}
      </span>
      <h1 className="mt-5 text-xl font-semibold tracking-tight text-balance text-gray-900">
        {title}
      </h1>
      <p className="mt-2 text-sm text-pretty text-gray-500">{description}</p>
      <div className="mt-6 flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:justify-center">
        {actions}
      </div>
      {reference && <ReferenceChip value={reference} />}
    </div>
  </div>
);
