"use client";

import clsx from "clsx";
import { Children, createContext, ReactNode, useContext } from "react";
import { Skeleton } from "@mantine/core";

import { CountUp } from "./count-up";

export type Trend = "up" | "down" | "flat";
export type StatTone = "brand" | "gold" | "info" | "financed";

/*
 * Per-tone classes, spelled out literally so Tailwind can see them.
 * wash: soft corner glow · tile: gradient icon tile · accent: hover rule
 * · hover: border tint on hover.
 */
const TONES: Record<
  StatTone,
  { wash: string; tile: string; accent: string; hover: string }
> = {
  brand: {
    wash: "bg-[radial-gradient(circle,var(--color-brand-100)_0%,transparent_68%)]",
    tile: "bg-gradient-to-br from-brand-500 to-brand-700 shadow-[0_6px_16px_-6px_rgba(23,112,90,0.55)]",
    accent: "from-brand-500",
    hover: "hover:border-brand-200",
  },
  gold: {
    wash: "bg-[radial-gradient(circle,var(--color-gold-100)_0%,transparent_68%)]",
    tile: "bg-gradient-to-br from-gold-400 to-gold-600 shadow-[0_6px_16px_-6px_rgba(196,143,44,0.55)]",
    accent: "from-gold-500",
    hover: "hover:border-gold-200",
  },
  info: {
    wash: "bg-[radial-gradient(circle,var(--color-info-100)_0%,transparent_68%)]",
    tile: "bg-gradient-to-br from-info-400 to-info-600 shadow-[0_6px_16px_-6px_rgba(21,112,239,0.5)]",
    accent: "from-info-500",
    hover: "hover:border-info-200",
  },
  financed: {
    wash: "bg-[radial-gradient(circle,#ebe1f8_0%,transparent_68%)]",
    tile: "bg-gradient-to-br from-financed-500 to-financed-700 shadow-[0_6px_16px_-6px_rgba(129,80,200,0.55)]",
    accent: "from-financed-500",
    hover: "hover:border-financed-500/30",
  },
};

const ROTATION: StatTone[] = ["brand", "gold", "info", "financed"];

/** Set by StatGrid so each card in a row gets its own tone automatically. */
const ToneContext = createContext<StatTone | null>(null);

/** Forces any icon passed in (whatever its colour prop) to render white. */
const WHITE_ICON =
  "[&_[stroke]:not([stroke=none])]:stroke-white [&_[fill]:not([fill=none])]:fill-white";

/**
 * KPI tile: label, headline number (+ unit), optional delta and caption.
 * Each card carries a tone (auto-assigned inside StatGrid) that colours
 * its icon tile, corner wash and hover accent; the number counts up.
 */
export const StatCard = ({
  label,
  value,
  unit,
  icon,
  delta,
  trend = "flat",
  caption,
  loading,
  tone,
  onClick,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  icon?: ReactNode;
  /** Short change figure, e.g. "+12 MT" or "+3". */
  delta?: ReactNode;
  trend?: Trend;
  /** Context for the delta, e.g. "last 2 months". */
  caption?: ReactNode;
  loading?: boolean;
  tone?: StatTone;
  onClick?: () => void;
  className?: string;
}) => {
  const fromGrid = useContext(ToneContext);
  const t = TONES[tone ?? fromGrid ?? "brand"];
  const interactive = Boolean(onClick);

  return (
    <div
      onClick={onClick}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      className={clsx(
        "group relative flex min-w-0 flex-col gap-2.5 overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-4 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:gap-3 sm:p-5",
        t.hover,
        interactive &&
          "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30",
        className
      )}
    >
      <span
        aria-hidden
        className={clsx(
          "pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full transition-transform duration-700 group-hover:scale-125",
          t.wash
        )}
      />
      <div className="relative flex items-start justify-between gap-3">
        <span className="min-w-0 truncate pt-1 text-sm font-medium text-gray-600">
          {label}
        </span>
        {icon && (
          <span
            className={clsx(
              "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105",
              t.tile,
              WHITE_ICON
            )}
          >
            {icon}
          </span>
        )}
      </div>
      {loading ? (
        <Skeleton height={32} width="60%" radius="sm" className="relative" />
      ) : (
        <div className="relative flex items-baseline gap-1.5">
          <span className="text-2xl font-semibold leading-none tracking-tight text-gray-900 tabular-nums sm:text-[1.875rem]">
            <CountUp value={value} />
          </span>
          {unit && (
            <span className="text-sm font-medium text-gray-500">{unit}</span>
          )}
        </div>
      )}
      {(delta || caption) && !loading && (
        <div className="relative flex flex-wrap items-center gap-1.5 text-xs">
          {delta && (
            <span
              className={clsx(
                "inline-flex items-center rounded-md px-1.5 py-0.5 font-medium tabular-nums",
                trend === "up" && "bg-success-50 text-success-700",
                trend === "down" && "bg-danger-50 text-danger-700",
                trend === "flat" && "bg-gray-100 text-gray-600"
              )}
            >
              {trend === "up" ? "↑ " : trend === "down" ? "↓ " : ""}
              {delta}
            </span>
          )}
          {caption && <span className="text-gray-500">{caption}</span>}
        </div>
      )}
      <span
        aria-hidden
        className={clsx(
          "pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r to-transparent transition-transform duration-500 group-hover:scale-x-100",
          t.accent
        )}
      />
    </div>
  );
};

/** Responsive grid for a band of StatCards; assigns each card a tone. */
export const StatGrid = ({
  children,
  columns = 3,
}: {
  children: ReactNode;
  columns?: 2 | 3 | 4;
}) => (
  <div
    className={clsx(
      "grid grid-cols-2 gap-3 sm:gap-4",
      columns === 3 && "lg:grid-cols-3",
      columns === 4 && "lg:grid-cols-4"
    )}
  >
    {Children.toArray(children).map((child, i) => (
      <ToneContext.Provider key={i} value={ROTATION[i % ROTATION.length]}>
        {child}
      </ToneContext.Provider>
    ))}
  </div>
);

/** Derive a trend from a signed number (for delta badges). */
export const trendOf = (n: number | null | undefined): Trend =>
  !n ? "flat" : n > 0 ? "up" : "down";
