"use client";

import { ReactNode } from "react";
import { Skeleton } from "@mantine/core";
import clsx from "clsx";

/**
 * Analytics primitives — stat tiles and chart chrome shared by the admin
 * dashboards.
 *
 * CATEGORICAL PALETTE (fixed order, never cycled). Validated for the light
 * chart surface: lightness band, chroma floor, CVD separation, normal-vision
 * separation and 3:1 contrast all PASS. Adding a 6th series is not a new hue
 * — fold it into "Other" or facet the chart.
 */
export const SERIES = [
  "#5925DC", // violet
  "#0E9384", // teal
  "#B54708", // amber
  "#C11574", // pink
  "#3E7BFA", // blue
] as const;

/** Sequential (magnitude) — one hue, light → dark. */
export const SEQUENTIAL = [
  "#E0DDFF",
  "#BDB4FE",
  "#9B8AFB",
  "#7A5AF8",
  "#5925DC",
] as const;

export const AXIS_INK = "#98A2B3";
export const GRID_INK = "#F2F4F7";

export type StatTone = "violet" | "teal" | "amber" | "pink" | "blue" | "slate";

const TONE: Record<
  StatTone,
  { ring: string; tint: string; chip: string; value: string }
> = {
  violet: {
    ring: "ring-[#E0DDFF]/70",
    tint: "bg-[radial-gradient(140%_140%_at_0%_0%,#F4F3FF_0%,#FFFFFF_55%)]",
    chip: "bg-gradient-to-br from-[#7a4cff] to-[#5925DC] shadow-[0_6px_14px_-6px_rgba(122,76,255,0.6)]",
    value: "text-[#101828]",
  },
  teal: {
    ring: "ring-[#99F6E0]/70",
    tint: "bg-[radial-gradient(140%_140%_at_0%_0%,#F0FDF9_0%,#FFFFFF_55%)]",
    chip: "bg-gradient-to-br from-[#2ED3B7] to-[#0E9384] shadow-[0_6px_14px_-6px_rgba(14,147,132,0.55)]",
    value: "text-[#101828]",
  },
  amber: {
    ring: "ring-[#FEDF89]/70",
    tint: "bg-[radial-gradient(140%_140%_at_0%_0%,#FFFAEB_0%,#FFFFFF_55%)]",
    chip: "bg-gradient-to-br from-[#FDB022] to-[#B54708] shadow-[0_6px_14px_-6px_rgba(181,71,8,0.5)]",
    value: "text-[#101828]",
  },
  pink: {
    ring: "ring-[#FCCEEE]/70",
    tint: "bg-[radial-gradient(140%_140%_at_0%_0%,#FDF2FA_0%,#FFFFFF_55%)]",
    chip: "bg-gradient-to-br from-[#EE46BC] to-[#C11574] shadow-[0_6px_14px_-6px_rgba(193,21,116,0.5)]",
    value: "text-[#101828]",
  },
  blue: {
    ring: "ring-[#B2DDFF]/70",
    tint: "bg-[radial-gradient(140%_140%_at_0%_0%,#EFF8FF_0%,#FFFFFF_55%)]",
    chip: "bg-gradient-to-br from-[#53B1FD] to-[#175CD3] shadow-[0_6px_14px_-6px_rgba(23,92,211,0.5)]",
    value: "text-[#101828]",
  },
  slate: {
    ring: "ring-[#E4E7EC]",
    tint: "bg-white",
    chip: "bg-gradient-to-br from-[#98A2B3] to-[#475467] shadow-[0_6px_14px_-6px_rgba(71,84,103,0.5)]",
    value: "text-[#101828]",
  },
};

/**
 * Headline number tile. The value is the hero — label above, optional
 * sub-line below, icon chip on the right.
 */
export const StatTile = ({
  label,
  value,
  sub,
  icon,
  tone = "violet",
  loading,
  onClick,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: ReactNode;
  tone?: StatTone;
  loading?: boolean;
  onClick?: () => void;
}) => {
  const t = TONE[tone];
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
        "relative overflow-hidden rounded-2xl ring-1 p-4 flex items-start justify-between gap-3 transition-all",
        t.ring,
        t.tint,
        "shadow-[0_1px_2px_rgba(16,24,40,0.04)]",
        interactive &&
          "cursor-pointer hover:shadow-[0_10px_28px_-16px_rgba(16,24,40,0.28)] hover:-translate-y-px",
      )}
    >
      <div className="flex flex-col gap-1.5 min-w-0">
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#667085]">
          {label}
        </span>
        {loading ? (
          <Skeleton height={28} width={90} radius="sm" />
        ) : (
          <span
            className={clsx(
              "text-2xl font-bold tracking-tight tabular-nums",
              t.value,
            )}
          >
            {value}
          </span>
        )}
        {sub ? (
          <span className="text-[11px] text-[#667085] truncate">{sub}</span>
        ) : null}
      </div>
      {icon ? (
        <span
          className={clsx(
            "inline-flex items-center justify-center w-9 h-9 rounded-xl flex-shrink-0",
            t.chip,
          )}
        >
          {icon}
        </span>
      ) : null}
    </div>
  );
};

/**
 * Chart-shaped loading placeholder. Mirrors the plot's geometry — axis rail
 * plus bars of varying height — so the layout doesn't jump when data lands.
 */
export const ChartSkeleton = ({
  height = 260,
  bars = 12,
  orientation = "vertical",
}: {
  height?: number;
  bars?: number;
  orientation?: "vertical" | "horizontal";
}) => {
  // Deterministic pseudo-heights: no Math.random so SSR and client agree.
  const ratio = (i: number) => 0.35 + ((i * 37) % 55) / 100;

  if (orientation === "horizontal") {
    return (
      <div
        className="flex flex-col justify-between gap-2 animate-pulse"
        style={{ height }}
      >
        {Array.from({ length: Math.min(bars, 7) }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="h-2.5 rounded bg-[#F2F4F7]" style={{ width: 84 }} />
            <div
              className="h-4 rounded bg-[#F2F4F7]"
              style={{ width: `${ratio(i) * 100}%` }}
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 animate-pulse" style={{ height }}>
      <div className="flex-1 flex items-end gap-1.5">
        {Array.from({ length: bars }).map((_, i) => (
          <div
            key={i}
            className="flex-1 rounded-t bg-[#F2F4F7]"
            style={{ height: `${ratio(i) * 100}%` }}
          />
        ))}
      </div>
      <div className="h-px bg-[#EAECF0]" />
      <div className="flex justify-between">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-2 w-8 rounded bg-[#F2F4F7]" />
        ))}
      </div>
    </div>
  );
};

/** Compact in-card empty state for charts and mini-tables. */
export const ChartEmpty = ({
  icon,
  title,
  description,
  height = 260,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  height?: number;
  action?: ReactNode;
  /** Pass `flex-1` inside a stretched card so it centres in the free space. */
  className?: string;
}) => (
  <div
    className={clsx(
      "flex flex-col items-center justify-center text-center gap-2 px-6",
      className,
    )}
    style={{ minHeight: height }}
  >
    <span className="relative flex items-center justify-center mb-0.5">
      <span
        aria-hidden
        className="absolute inline-flex h-14 w-14 rounded-full bg-[#F4F3FF] opacity-70"
      />
      <span className="relative inline-flex h-11 w-11 items-center justify-center rounded-full bg-white ring-4 ring-[#F4F3FF]">
        {icon}
      </span>
    </span>
    <p className="text-sm font-semibold text-[#101828]">{title}</p>
    <p className="text-xs text-[#667085] max-w-[280px] leading-relaxed">
      {description}
    </p>
    {action ? <div className="mt-1">{action}</div> : null}
  </div>
);

/** Card wrapper for a chart: title, optional action slot, and the plot. */
export const ChartCard = ({
  title,
  subtitle,
  action,
  legend,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  legend?: ReactNode;
  children: ReactNode;
  className?: string;
}) => (
  <div
    className={clsx(
      "bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] p-5 flex flex-col gap-4",
      className,
    )}
  >
    <div className="flex items-start justify-between gap-3 flex-wrap">
      <div className="flex flex-col gap-0.5 min-w-0">
        <h3 className="text-sm font-semibold text-[#101828]">{title}</h3>
        {subtitle ? (
          <p className="text-xs text-[#667085]">{subtitle}</p>
        ) : null}
      </div>
      {action}
    </div>
    {legend}
    {children}
  </div>
);

/**
 * Legend. Always rendered for ≥2 series so identity is never colour-alone —
 * the swatch sits beside a text label in normal ink.
 */
export const ChartLegend = ({
  items,
}: {
  items: { label: string; color: string }[];
}) => (
  <div className="flex items-center gap-4 flex-wrap">
    {items.map((i) => (
      <span
        key={i.label}
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#475467]"
      >
        <span
          aria-hidden
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: i.color }}
        />
        {i.label}
      </span>
    ))}
  </div>
);

/** Shared Recharts tooltip surface. */
export const TooltipCard = ({
  title,
  rows,
}: {
  title?: string;
  rows: { label: string; value: string; color?: string }[];
}) => (
  <div className="rounded-xl border border-gray-100 bg-white px-3 py-2.5 shadow-[0_12px_28px_-12px_rgba(16,24,40,0.28)]">
    {title ? (
      <p className="text-[11px] font-semibold text-[#101828] mb-1.5">{title}</p>
    ) : null}
    <div className="flex flex-col gap-1">
      {rows.map((r) => (
        <div
          key={r.label}
          className="flex items-center justify-between gap-4 text-[11px]"
        >
          <span className="inline-flex items-center gap-1.5 text-[#667085]">
            {r.color ? (
              <span
                aria-hidden
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: r.color }}
              />
            ) : null}
            {r.label}
          </span>
          <span className="font-semibold text-[#101828] tabular-nums">
            {r.value}
          </span>
        </div>
      ))}
    </div>
  </div>
);
