"use client";

import clsx from "clsx";

import { Shimmer, ShimmerLine } from "./shimmer";

/**
 * Per-column placeholder profile. Drives the visual shape of the
 * skeleton row so a long "client name" cell isn't pretending to be a
 * single-glyph status pill.
 */
export type TableColShape =
  | "text-sm" /** narrow text (id, code, qty) */
  | "text-md" /** standard text (name, commodity) */
  | "text-lg" /** wide text (address, description) */
  | "pill" /** rounded badge */
  | "money" /** right-aligned money cell */
  | "icon"; /** single tiny glyph */

const COL_WIDTHS: Record<TableColShape, string> = {
  "text-sm": "65%",
  "text-md": "80%",
  "text-lg": "90%",
  pill: "60px",
  money: "70%",
  icon: "20px",
};

const COL_HEIGHTS: Record<TableColShape, number> = {
  "text-sm": 10,
  "text-md": 12,
  "text-lg": 12,
  pill: 18,
  money: 12,
  icon: 14,
};

const COL_ROUNDED: Record<TableColShape, "sm" | "md" | "full"> = {
  "text-sm": "sm",
  "text-md": "sm",
  "text-lg": "sm",
  pill: "full",
  money: "sm",
  icon: "md",
};

interface Props {
  /**
   * Either the column count (renders text-md for every cell) or an
   * explicit per-column shape array so the placeholder matches the real
   * row's visual rhythm.
   */
  columns: number | TableColShape[];
  rows?: number;
  /** Render a leading checkbox cell to match selectable tables. */
  withCheckbox?: boolean;
  /** Render the header row above the body skeletons. */
  withHeader?: boolean;
  className?: string;
  /** Custom row padding ('compact' = py-2.5, 'standard' = py-3.5). */
  density?: "compact" | "standard";
}

const cols = (input: Props["columns"]): TableColShape[] => {
  if (typeof input === "number") {
    return Array.from({ length: input }, () => "text-md" as const);
  }
  return input;
};

/**
 * Reusable table loading skeleton built on the gradient-sweep Shimmer
 * primitive. Mounts in place of the body during load so the existing
 * table chrome (header, pagination footer) stays visible — keeps
 * perceived load time short because the layout doesn't shift.
 *
 * Usage:
 *
 * ```tsx
 * {isLoading ? (
 *   <TableSkeleton
 *     columns={["text-md", "text-md", "text-sm", "pill"]}
 *     rows={6}
 *   />
 * ) : (
 *   <RealRows ... />
 * )}
 * ```
 */
export const TableSkeleton = ({
  columns,
  rows = 6,
  withCheckbox,
  withHeader,
  className,
  density = "standard",
}: Props) => {
  const shapes = cols(columns);
  const rowPad =
    density === "compact" ? "py-2.5 px-4" : "py-3.5 px-4";

  return (
    <div
      role="status"
      aria-label="Loading data"
      className={clsx("w-full divide-y divide-gray-100", className)}
    >
      {withHeader && (
        <div className="flex items-center bg-[#F9FAFB] px-4 py-2.5 gap-3 border-b border-gray-100">
          {withCheckbox && <Shimmer width={16} height={16} rounded="sm" />}
          {shapes.map((shape, idx) => (
            <div key={idx} className="flex-1 min-w-0">
              <ShimmerLine width="40%" height={9} />
            </div>
          ))}
        </div>
      )}

      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          className={clsx("flex items-center gap-3", rowPad)}
          // Slightly stagger each row's animation so the sweep ripples
          // down the column instead of flashing the whole list in lock
          // step — feels much more alive without costing performance.
          style={{
            animationDelay: `${rowIdx * 60}ms`,
          }}
        >
          {withCheckbox && <Shimmer width={16} height={16} rounded="sm" />}
          {shapes.map((shape, colIdx) => (
            <div
              key={colIdx}
              className={clsx(
                "flex-1 min-w-0",
                shape === "money" && "flex justify-end"
              )}
            >
              <Shimmer
                width={COL_WIDTHS[shape]}
                height={COL_HEIGHTS[shape]}
                rounded={COL_ROUNDED[shape]}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};
