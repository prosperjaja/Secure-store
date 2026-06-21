"use client";

import clsx from "clsx";

/**
 * Shimmer — animated loading placeholder with a real gradient sweep.
 *
 * Pairs with the `.shimmer-base` / `.shimmer-brand` classes in
 * `app/globals.css`. The animation runs in GPU-accelerated transform
 * space so dozens of placeholders in a list stay smooth.
 *
 * Composition:
 *  - `<Shimmer />` — a single block. Size with `width`/`height` props or
 *    standard Tailwind `w-*` / `h-*` via `className`.
 *  - `<ShimmerLine />` — typographic placeholder (sensible h-* defaults).
 *  - `<ShimmerCircle />` — round (avatars, status dots).
 *  - `<ShimmerStack />` — vertical stack of N lines with varied widths.
 *
 * Use the `tone="brand"` prop when the placeholder sits on a brand
 * gradient (hero sections) so the sweep picks up purple instead of
 * gray — keeps the visual continuity.
 */
type Tone = "default" | "brand";

interface BaseProps {
  className?: string;
  width?: number | string;
  height?: number | string;
  rounded?: "sm" | "md" | "lg" | "full" | "none";
  tone?: Tone;
  style?: React.CSSProperties;
}

const ROUNDED: Record<NonNullable<BaseProps["rounded"]>, string> = {
  none: "",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
  full: "rounded-full",
};

const toneClass = (tone: Tone | undefined): string =>
  tone === "brand" ? "shimmer-base shimmer-brand" : "shimmer-base";

export const Shimmer = ({
  className,
  width,
  height,
  rounded = "md",
  tone = "default",
  style,
}: BaseProps) => (
  <div
    aria-hidden
    className={clsx(toneClass(tone), ROUNDED[rounded], className)}
    style={{
      width,
      height,
      ...style,
    }}
  />
);

interface ShimmerLineProps extends Omit<BaseProps, "height"> {
  height?: number | string;
}

/** Single text-line placeholder. Defaults to h-3 for body, h-4 for label-ish copy. */
export const ShimmerLine = ({
  className,
  width = "100%",
  height = 12,
  rounded = "sm",
  tone,
}: ShimmerLineProps) => (
  <Shimmer
    width={width}
    height={height}
    rounded={rounded}
    tone={tone}
    className={className}
  />
);

interface ShimmerCircleProps {
  size?: number | string;
  className?: string;
  tone?: Tone;
}

export const ShimmerCircle = ({
  size = 32,
  className,
  tone,
}: ShimmerCircleProps) => (
  <Shimmer
    width={size}
    height={size}
    rounded="full"
    tone={tone}
    className={className}
  />
);

interface ShimmerStackProps {
  lines?: number;
  /** Comma list / array of widths cycled across lines for natural variance. */
  widths?: (number | string)[];
  gap?: number;
  className?: string;
  tone?: Tone;
}

/**
 * Vertical stack of placeholder lines with cycled widths. Defaults to
 * three lines (100%, 80%, 60%) which reads as a paragraph block. Useful
 * for skeletoning short text content.
 */
export const ShimmerStack = ({
  lines = 3,
  widths = ["100%", "80%", "60%"],
  gap = 8,
  className,
  tone,
}: ShimmerStackProps) => (
  <div
    className={clsx("flex flex-col", className)}
    style={{ gap }}
    aria-hidden
  >
    {Array.from({ length: lines }).map((_, idx) => (
      <ShimmerLine
        key={idx}
        width={widths[idx % widths.length]}
        tone={tone}
      />
    ))}
  </div>
);
