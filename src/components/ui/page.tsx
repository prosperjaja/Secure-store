import clsx from "clsx";
import Link from "next/link";
import { Children, ReactNode } from "react";
import { ArrowLeft2 } from "iconsax-reactjs";

import { gray } from "./tokens";
import { DocumentTitle } from "../shared/document-title";

/**
 * Scroll container + content column for every authenticated page.
 *
 * The outer element owns scrolling; the inner column is a plain block-flow
 * stack. Nothing inside can be squeezed by flexbox, which is what used to
 * crush page headers when a tall table shared a `h-full flex-col` parent.
 * Content spans the full width; a soft pine wash sits behind the header
 * and each section fades up in turn.
 */
export const Page = ({
  children,
  className,
  width = "wide",
}: {
  children: ReactNode;
  className?: string;
  /** `wide` fills the screen; `narrow` caps form-heavy pages for readability. */
  width?: "wide" | "narrow";
}) => (
  // Vertical scrolling only: the page itself must never slide sideways.
  // Anything genuinely wide (tables) scrolls inside its own card.
  <div className="relative flex-1 min-w-0 overflow-y-auto overflow-x-hidden">
    {/* Decorative wash, clipped to its own box so it can't widen the page. */}
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 h-72 overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-b from-brand-100/60 via-brand-50/40 to-transparent" />
      <div className="absolute -top-24 -right-24 h-72 w-[40%] rounded-full bg-gold-100/40 blur-3xl" />
    </div>
    <div
      className={clsx(
        // A child that renders nothing leaves an empty wrapper; hidden, it
        // takes no gap.
        "relative w-full px-3 py-4 sm:px-5 sm:py-5 xl:px-6 flex flex-col gap-4 sm:gap-5 [&>*]:shrink-0 [&>*:empty]:hidden",
        width === "narrow" && "max-w-[1200px]",
        className
      )}
    >
      {Children.toArray(children).map((child, i) => (
        <div
          key={i}
          className="animate-fade-up min-w-0"
          style={{ animationDelay: `${Math.min(i, 6) * 70}ms` }}
        >
          {child}
        </div>
      ))}
    </div>
  </div>
);

/**
 * Page title block: optional eyebrow, title, one-line description and a
 * right-aligned action slot. Deliberately quiet — the data is the hero.
 */
/** "← Section" link back to a list page from a detail page. */
export const BackLink = ({
  href,
  label,
  onClick,
}: {
  href?: string;
  label: string;
  onClick?: () => void;
}) => {
  const cls =
    "group mb-2 inline-flex w-fit items-center gap-1.5 rounded-lg py-1 pr-2 text-sm font-medium text-gray-500 transition-colors hover:text-gray-900";
  const inner = (
    <>
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white/80 ring-1 ring-inset ring-gray-200 transition-transform group-hover:-translate-x-0.5">
        <ArrowLeft2 size={13} color={gray[600]} />
      </span>
      {label}
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
};

export const PageHeader = ({
  back,
  eyebrow,
  title,
  description,
  actions,
  meta,
  documentTitle,
}: {
  /** Detail pages: link back to their list, e.g. { href: "/managers", label: "Managers" }. */
  back?: { href: string; label: string };
  eyebrow?: ReactNode;
  title: ReactNode;
  /** The browser tab's name, when `title` isn't plain text (a detail
   *  page's name with a badge). */
  documentTitle?: string;
  description?: ReactNode;
  actions?: ReactNode;
  /** Small inline context under the title (e.g. warehouse name, counts). */
  meta?: ReactNode;
}) => (
  <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <DocumentTitle
      title={documentTitle ?? (typeof title === "string" ? title : undefined)}
    />
    <div className="flex min-w-0 flex-col gap-1">
      {back && <BackLink href={back.href} label={back.label} />}
      {eyebrow && (
        <span className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-medium text-brand-800 ring-1 ring-inset ring-brand-200/80 backdrop-blur">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-brand-500" />
          {eyebrow}
        </span>
      )}
      <h1 className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-[1.75rem]">
        {title}
      </h1>
      {description && (
        <p className="max-w-2xl text-sm text-gray-500">{description}</p>
      )}
      {meta && (
        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-500">
          {meta}
        </div>
      )}
    </div>
    {actions && (
      <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
    )}
  </header>
);

/** White surface with an optional titled header row. */
export const Card = ({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
  flush,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Drop body padding — for tables and lists that run edge to edge. */
  flush?: boolean;
}) => (
  <section
    className={clsx(
      "min-w-0 rounded-2xl border border-gray-200/80 bg-white shadow-xs transition-shadow duration-300 hover:shadow-sm",
      className
    )}
  >
    {(title || actions) && (
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          {title && (
            <h2 className="text-base font-semibold tracking-tight text-gray-900">
              {title}
            </h2>
          )}
          {description && (
            <p className="text-sm text-gray-500">{description}</p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
    )}
    <div className={clsx(!flush && "p-5", bodyClassName)}>{children}</div>
  </section>
);

/** Row of controls above a list: search on the left, filters/actions right. */
export const Toolbar = ({
  children,
  actions,
}: {
  children?: ReactNode;
  actions?: ReactNode;
}) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
      {children}
    </div>
    {actions && (
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
    )}
  </div>
);
