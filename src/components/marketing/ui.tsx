import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { ReactNode } from "react";

/*
 * Building blocks for the public site. One typeface (Geist, the app's
 * own), one accent (pine), hairlines instead of heavy cards: the site
 * should look like the product it describes.
 */

export const Container = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div className={clsx("mx-auto w-full max-w-[1180px] px-5 sm:px-8", className)}>
    {children}
  </div>
);

/** A band of the page; `tone` sets its ground. */
export const Section = ({
  id,
  label,
  tone = "white",
  className,
  children,
}: {
  id?: string;
  label?: string;
  tone?: "white" | "muted" | "pine";
  className?: string;
  children: ReactNode;
}) => (
  <section
    id={id}
    aria-label={label}
    className={clsx(
      "scroll-mt-20 py-20 sm:py-28",
      tone === "muted" && "border-y border-gray-200/70 bg-gray-50",
      tone === "pine" && "bg-brand-950 text-white",
      className,
    )}
  >
    <Container>{children}</Container>
  </section>
);

export const Eyebrow = ({
  children,
  tone = "dark",
}: {
  children: ReactNode;
  tone?: "dark" | "light";
}) => (
  <p
    className={clsx(
      "text-[14px] font-medium",
      tone === "light" ? "text-brand-300" : "text-brand-700",
    )}
  >
    {children}
  </p>
);

/** A section's eyebrow, title and lead. */
export const SectionHeading = ({
  eyebrow,
  title,
  lead,
  tone = "dark",
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  tone?: "dark" | "light";
  className?: string;
}) => (
  <div className={clsx("max-w-2xl", className)}>
    {eyebrow && <Eyebrow tone={tone}>{eyebrow}</Eyebrow>}
    <h2
      className={clsx(
        "site-heading text-balance text-[2rem] font-semibold leading-[1.1] sm:text-[2.5rem]",
        eyebrow && "mt-3",
        tone === "light" ? "text-white" : "text-gray-900",
      )}
    >
      {title}
    </h2>
    {lead && (
      <p
        className={clsx(
          "mt-5 text-pretty text-[17px] leading-[1.65]",
          tone === "light" ? "text-brand-100/75" : "text-gray-600",
        )}
      >
        {lead}
      </p>
    )}
  </div>
);

/** The top of every page but home: what the page is about. */
export const PageHeader = ({
  eyebrow,
  title,
  lead,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
}) => (
  <div className="border-b border-gray-200/70">
    <Container className="pb-14 pt-14 sm:pb-20 sm:pt-24">
      <div className="max-w-3xl animate-fade-up">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="site-title mt-4 text-balance text-[2.5rem] font-semibold leading-[1.04] text-gray-900 sm:text-[3.5rem]">
          {title}
        </h1>
        {lead && (
          <p className="mt-6 max-w-2xl text-pretty text-[18px] leading-[1.65] text-gray-600">
            {lead}
          </p>
        )}
        {children}
      </div>
    </Container>
  </div>
);

const BUTTON = {
  primary: "bg-brand-900 text-white hover:bg-brand-800",
  secondary:
    "bg-white text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 hover:ring-gray-400",
  // On the pine ground.
  light: "bg-white text-brand-950 hover:bg-brand-50",
  outline: "text-white ring-1 ring-inset ring-white/30 hover:bg-white/10",
};

export const ButtonLink = ({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
}: {
  href: string;
  variant?: keyof typeof BUTTON;
  size?: "md" | "lg";
  className?: string;
  children: ReactNode;
}) => (
  <Link
    href={href}
    className={clsx(
      "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
      size === "lg" ? "h-12 px-5 text-[15px]" : "h-10 px-4 text-[14px]",
      BUTTON[variant],
      className,
    )}
  >
    {children}
  </Link>
);

export const Arrow = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 16 16"
    aria-hidden
    className={clsx(
      "size-4 shrink-0 transition-transform group-hover:translate-x-0.5",
      className,
    )}
  >
    <path
      d="M3 8h9.5M8.5 4l4 4-4 4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** A text link with an arrow, for "read more". */
export const ArrowLink = ({
  href,
  tone = "dark",
  className,
  children,
}: {
  href: string;
  tone?: "dark" | "light";
  className?: string;
  children: ReactNode;
}) => (
  <Link
    href={href}
    className={clsx(
      "group inline-flex items-center gap-1.5 text-[15px] font-medium",
      tone === "light"
        ? "text-brand-200 hover:text-white"
        : "text-brand-700 hover:text-brand-900",
      className,
    )}
  >
    {children}
    <Arrow />
  </Link>
);

export const Check = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 20 20"
    aria-hidden
    className={clsx("size-5 shrink-0 text-brand-600", className)}
  >
    <path
      d="M5 10.5l3.2 3.2L15 6.8"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** A list of short statements, each with a tick. */
export const CheckList = ({
  items,
  className,
}: {
  items: ReactNode[];
  className?: string;
}) => (
  <ul className={clsx("flex flex-col gap-3.5", className)}>
    {items.map((item, i) => (
      <li
        key={i}
        className="flex items-start gap-3 text-[16px] leading-[1.6] text-gray-700"
      >
        <Check className="mt-[3px]" />
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

/** A screenshot of the app, framed. Its figures are example data. */
export const ProductShot = ({
  src,
  alt,
  width = 2880,
  height = 1800,
  sizes = "(min-width: 1180px) 1116px, 100vw",
  priority,
  className,
}: {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) => (
  <div
    className={clsx(
      "rounded-[14px] bg-gray-100 p-1.5 shadow-[0_40px_80px_-48px_rgba(6,36,30,0.45)] ring-1 ring-gray-200/80 sm:p-2",
      className,
    )}
  >
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      priority={priority}
      className="h-auto w-full rounded-[9px] ring-1 ring-black/[0.06]"
    />
  </div>
);
