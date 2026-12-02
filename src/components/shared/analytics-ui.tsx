"use client";

import { ReactNode } from "react";
import clsx from "clsx";
import { StatCard, StatTone as KitTone } from "../ui/stat-card";
import { chartPalette, gray, sequential } from "../ui/tokens";

/**
 * Analytics primitives — stat tiles and chart chrome shared by the admin
 * dashboards.
 *
 * The categorical and sequential palettes come from ui/tokens (validated,
 * fixed order). Adding a 7th series is not a new hue — fold it into
 * "Other" or facet the chart.
 */
export const SERIES = chartPalette.slice(0, 5);

/** Sequential (magnitude) — one hue, light → dark. */
export const SEQUENTIAL = sequential;

export const AXIS_INK = gray[400];
export const GRID_INK = gray[100];

/** Kept for API compatibility. Tiles now share one calm treatment (the
 *  kit's StatCard look), so the tone no longer changes the colour. */
export type StatTone = "violet" | "teal" | "amber" | "pink" | "blue" | "slate";

/**
 * Headline number tile, visually identical to `ui/stat-card` StatCard:
 * label and icon chip on top, the number below, optional sub-line.
 */
/** Legacy tone names → kit tones. */
const TILE_TONE: Record<StatTone, KitTone> = {
  teal: "brand",
  slate: "brand",
  amber: "gold",
  blue: "info",
  violet: "financed",
  pink: "financed",
};
const TONE_CYCLE: KitTone[] = ["brand", "gold", "info", "financed"];

/** Stable tone from a label, so a row of tiles varies without an index. */
const toneFor = (label: string): KitTone => {
  let h = 0;
  for (let i = 0; i < label.length; i++) h = (h * 31 + label.charCodeAt(i)) | 0;
  return TONE_CYCLE[Math.abs(h) % TONE_CYCLE.length];
};

/** Admin-dashboard KPI tile — renders the kit StatCard. */
export const StatTile = ({
  label,
  value,
  sub,
  icon,
  tone,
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
}) => (
  <StatCard
    label={label}
    value={value}
    caption={sub}
    icon={icon}
    loading={loading}
    onClick={onClick}
    tone={tone ? TILE_TONE[tone] : toneFor(label)}
  />
);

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
            <div className="h-2.5 rounded bg-gray-100" style={{ width: 84 }} />
            <div
              className="h-4 rounded bg-gray-100"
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
            className="flex-1 rounded-t bg-gray-100"
            style={{ height: `${ratio(i) * 100}%` }}
          />
        ))}
      </div>
      <div className="h-px bg-gray-200" />
      <div className="flex justify-between">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-2 w-8 rounded bg-gray-100" />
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
      "flex flex-col items-center justify-center gap-2 px-6 text-center",
      className,
    )}
    style={{ minHeight: height }}
  >
    <span className="mb-1 inline-flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
      {icon}
    </span>
    <p className="text-sm font-semibold text-gray-900">{title}</p>
    <p className="max-w-[300px] text-sm text-gray-500">{description}</p>
    {action ? <div className="mt-1">{action}</div> : null}
  </div>
);

/** Card wrapper for a chart: header row (title, subtitle, action) above
 *  the legend and plot. Same surface as the kit `Card`. */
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
  <section
    className={clsx(
      "flex min-w-0 flex-col rounded-xl border border-gray-200 bg-white shadow-xs",
      className,
    )}
  >
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h3 className="text-base font-semibold tracking-tight text-gray-900">
          {title}
        </h3>
        {subtitle ? <p className="text-sm text-gray-500">{subtitle}</p> : null}
      </div>
      {action}
    </div>
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-5">
      {legend}
      {children}
    </div>
  </section>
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
  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
    {items.map((i) => (
      <span
        key={i.label}
        className="inline-flex items-center gap-1.5 text-xs text-gray-600"
      >
        <span
          aria-hidden
          className="h-2.5 w-2.5 rounded-sm"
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
  <div className="min-w-[160px] rounded-lg border border-gray-200 bg-white px-3 py-2.5 shadow-md">
    {title ? (
      <p className="mb-1.5 text-xs font-semibold text-gray-900">{title}</p>
    ) : null}
    <div className="flex flex-col gap-1">
      {rows.map((r) => (
        <div
          key={r.label}
          className="flex items-center justify-between gap-4 text-xs"
        >
          <span className="inline-flex items-center gap-1.5 text-gray-500">
            {r.color ? (
              <span
                aria-hidden
                className="h-2 w-2 rounded-sm"
                style={{ backgroundColor: r.color }}
              />
            ) : null}
            {r.label}
          </span>
          <span className="font-medium text-gray-900 tabular-nums">
            {r.value}
          </span>
        </div>
      ))}
    </div>
  </div>
);
