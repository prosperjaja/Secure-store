"use client";

import clsx from "clsx";
import { KeyboardEvent, ReactNode, useEffect } from "react";
import { Skeleton } from "@mantine/core";
import { ArrowLeft2, ArrowRight2 } from "iconsax-reactjs";

import { EmptyState } from "../shared/empty-state";
import { gray } from "./tokens";

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  /** Tailwind width/min-width classes for the column. */
  className?: string;
  /** Hide below the `md` breakpoint — keeps narrow screens readable. */
  hideOnMobile?: boolean;
  /** Titles the row's card on phones (default: the first column). */
  primary?: boolean;
}

export interface PaginationState {
  page: number;
  totalPages: number;
  total?: number;
  onChange: (page: number) => void;
}

const alignClass = (a?: Column<unknown>["align"]) =>
  a === "right" ? "text-right" : a === "center" ? "text-center" : "text-left";

/**
 * The one table. Owns the surface, header, loading skeleton, empty and
 * error states, row hover/click and pagination, so screens only describe
 * their columns. Numbers should be right-aligned via `align: "right"`.
 */
export function DataTable<T>({
  columns,
  rows,
  getRowId,
  loading,
  error,
  onRetry,
  onRowClick,
  empty,
  pagination,
  minWidth = 720,
  skeletonRows = 6,
  mobileCards = true,
}: {
  columns: Column<T>[];
  rows: T[] | undefined;
  getRowId: (row: T) => string;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  onRowClick?: (row: T) => void;
  empty?: { title: string; description?: string; action?: ReactNode };
  pagination?: PaginationState;
  minWidth?: number;
  skeletonRows?: number;
  /** Below `md`, show each row as a card (first column as its title, the
   *  rest as labelled fields) instead of a table that scrolls sideways. */
  mobileCards?: boolean;
}) {
  const list = rows ?? [];
  const showEmpty = !loading && !error && list.length === 0;

  // Past the last page (its last row was removed, or a filter shrank the
  // list): go back to the last page that has rows.
  const page = pagination?.page;
  const totalPages = pagination?.totalPages;
  const changePage = pagination?.onChange;
  useEffect(() => {
    if (loading || !changePage || !page || !totalPages) return;
    if (page > totalPages) changePage(totalPages);
  }, [loading, page, totalPages, changePage]);

  // Rows that open something can be reached with Tab and opened with Enter
  // or Space. Keys pressed on a button inside the row stay the button's.
  const rowKeyDown = (row: T) => (e: KeyboardEvent<HTMLTableRowElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onRowClick?.(row);
    }
  };

  // Phone cards: the first shown column leads; columns with a text header
  // become labelled fields; the rest (row actions) sit at the bottom.
  const shown = columns.filter((c) => !c.hideOnMobile);
  const lead = shown.find((c) => c.primary) ?? shown[0];
  const others = shown.filter((c) => c !== lead);
  const fields = others.filter((c) => typeof c.header === "string");
  const extras = others.filter((c) => typeof c.header !== "string");

  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-xs">
      {mobileCards && lead && (
        <ul className="divide-y divide-gray-100 md:hidden">
          {loading &&
            Array.from({ length: Math.min(skeletonRows, 4) }).map((_, r) => (
              <li key={`sk-${r}`} className="flex flex-col gap-3 px-4 py-4">
                <Skeleton height={14} width="60%" radius="sm" />
                <div className="grid grid-cols-2 gap-3">
                  <Skeleton height={10} width="80%" radius="sm" />
                  <Skeleton height={10} width="70%" radius="sm" />
                </div>
              </li>
            ))}
          {!loading &&
            !error &&
            list.map((row) => (
              <li key={getRowId(row)}>
                <div
                  role={onRowClick ? "button" : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (e) => {
                          if (e.target !== e.currentTarget) return;
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onRowClick(row);
                          }
                        }
                      : undefined
                  }
                  className={clsx(
                    "flex flex-col gap-3 px-4 py-3.5",
                    onRowClick &&
                      "cursor-pointer active:bg-brand-25 focus-visible:bg-brand-25 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 text-sm font-medium text-gray-900">
                      {lead.cell(row)}
                    </div>
                    {extras.length > 0 ? (
                      // Row actions sit beside the title; their clicks
                      // aren't row clicks.
                      <div
                        className="-my-1 flex shrink-0 items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => e.stopPropagation()}
                      >
                        {extras.map((c) => (
                          <div key={c.key}>{c.cell(row)}</div>
                        ))}
                      </div>
                    ) : (
                      onRowClick && (
                        <ArrowRight2
                          size={16}
                          color={gray[400]}
                          className="mt-0.5 shrink-0"
                        />
                      )
                    )}
                  </div>
                  {fields.length > 0 && (
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                      {fields.map((c) => (
                        <div key={c.key} className="min-w-0">
                          <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-gray-400">
                            {c.header}
                          </dt>
                          <dd
                            className={clsx(
                              "mt-0.5 min-w-0 break-words text-sm text-gray-700",
                              c.align === "right" && "tabular-nums"
                            )}
                          >
                            {c.cell(row)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              </li>
            ))}
        </ul>
      )}
      <div className={clsx("overflow-x-auto", mobileCards && lead && "max-md:hidden")}>
        <table className="w-full text-sm" style={{ minWidth }}>
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={clsx(
                    "relative whitespace-nowrap px-4 py-2.5 text-xs font-medium text-gray-500",
                    alignClass(c.align),
                    c.hideOnMobile && "hidden md:table-cell",
                    c.className
                  )}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading &&
              Array.from({ length: skeletonRows }).map((_, r) => (
                <tr key={`sk-${r}`}>
                  {columns.map((c, i) => (
                    <td
                      key={c.key}
                      className={clsx(
                        "px-4 py-3.5",
                        c.hideOnMobile && "hidden md:table-cell"
                      )}
                    >
                      <Skeleton
                        height={12}
                        width={i === 0 ? "70%" : "55%"}
                        radius="sm"
                        className={c.align === "right" ? "ml-auto" : undefined}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            {!loading &&
              !error &&
              list.map((row, i) => (
                <tr
                  key={getRowId(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={onRowClick ? rowKeyDown(row) : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  className={clsx(
                    "animate-fade-up transition-colors hover:bg-brand-25",
                    onRowClick &&
                      "cursor-pointer focus-visible:bg-brand-25 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600"
                  )}
                  style={{ animationDelay: `${Math.min(i, 10) * 30}ms` }}
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={clsx(
                        "px-4 py-3 text-gray-700",
                        alignClass(c.align),
                        c.align === "right" && "tabular-nums",
                        c.hideOnMobile && "hidden md:table-cell",
                        c.className
                      )}
                    >
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {error && (
        <EmptyState
          tone="error"
          title="Couldn't load this list"
          description="Something went wrong talking to the server."
          action={
            onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="text-sm font-medium text-brand-700 hover:underline"
              >
                Try again
              </button>
            )
          }
        />
      )}
      {showEmpty && (
        <EmptyState
          title={empty?.title ?? "Nothing here yet"}
          description={empty?.description}
          action={empty?.action}
        />
      )}

      {pagination && pagination.totalPages > 1 && !error && (
        <Pagination {...pagination} />
      )}
    </div>
  );
}

/** Page numbers with ellipses around the current page: 1 … 4 5 6 … 12 */
const pageWindow = (page: number, total: number): (number | "gap")[] => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, page - 1, page, page + 1]);
  const pages = [...set].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  pages.forEach((p, i) => {
    if (i > 0 && p - pages[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
};

export const Pagination = ({
  page,
  totalPages,
  total,
  onChange,
}: PaginationState) => {
  const canPrev = page > 1;
  const canNext = page < totalPages;
  const navBtn =
    "inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent";

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between gap-3 border-t border-gray-100 px-4 py-3"
    >
      <button
        type="button"
        className={navBtn}
        disabled={!canPrev}
        onClick={() => onChange(page - 1)}
      >
        <ArrowLeft2 size={14} color={gray[600]} />
        Previous
      </button>

      <div className="flex items-center gap-1">
        <span className="mr-2 hidden text-xs text-gray-500 sm:inline">
          Page {page} of {totalPages}
          {typeof total === "number" && ` · ${total.toLocaleString()} total`}
        </span>
        <div className="hidden items-center gap-1 sm:flex">
          {pageWindow(page, totalPages).map((p, i) =>
            p === "gap" ? (
              <span key={`gap-${i}`} className="px-1 text-sm text-gray-400">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                aria-current={p === page ? "page" : undefined}
                onClick={() => onChange(p)}
                className={clsx(
                  "h-8 min-w-8 rounded-md px-2 text-sm font-medium tabular-nums",
                  p === page
                    ? "bg-brand-50 text-brand-700"
                    : "text-gray-600 hover:bg-gray-100"
                )}
              >
                {p}
              </button>
            )
          )}
        </div>
      </div>

      <button
        type="button"
        className={navBtn}
        disabled={!canNext}
        onClick={() => onChange(page + 1)}
      >
        Next
        <ArrowRight2 size={14} color={gray[600]} />
      </button>
    </nav>
  );
};
