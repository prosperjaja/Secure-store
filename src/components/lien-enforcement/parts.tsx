"use client";

import { ReactNode } from "react";
import clsx from "clsx";
import { TickCircle } from "iconsax-reactjs";

import { LienStatus } from "@/src/api/types/collateral";
import { semantic } from "../ui/tokens";

export type LienStatusTab = LienStatus | "ALL";

export const LIEN_STATUS_TABS: { key: LienStatusTab; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "ACTIVE", label: "Active" },
  { key: "PARTIALLY_RELEASED", label: "Partially released" },
  { key: "RELEASED", label: "Released" },
  { key: "FORCE_RELEASED", label: "Force released" },
];

/** What the lien list is filtered by. Kept by the page, so it survives
 *  opening a lien and coming back. */
export interface LienFilters {
  search: string;
  status: LienStatusTab;
  /** Bank (financier org) id, "" for every bank. */
  bankId: string;
  /** Organisation (tenant) id, "" for every organisation. */
  orgId: string;
  page: number;
}

export const NO_LIEN_FILTERS: LienFilters = {
  search: "",
  status: "ALL",
  bankId: "",
  orgId: "",
  page: 1,
};

/** Only a lien that still holds goods can be force-released. */
export const isEnforceable = (status: LienStatus) =>
  status === "ACTIVE" || status === "PARTIALLY_RELEASED";

/** Numbered step of the force-release form; the marker turns into a tick
 *  once the step is done. */
export const Step = ({
  index,
  title,
  hint,
  done,
  children,
}: {
  index: number;
  title: string;
  hint: ReactNode;
  done: boolean;
  children: ReactNode;
}) => (
  <section className="flex gap-4">
    <div className="flex shrink-0 flex-col items-center">
      <span
        className={clsx(
          "inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors",
          done
            ? "bg-success-50 text-success-700"
            : "border border-gray-200 bg-white text-gray-500",
        )}
      >
        {done ? (
          <TickCircle size={16} color={semantic.success[700]} />
        ) : (
          index
        )}
      </span>
      <span className="my-1.5 w-px flex-1 bg-gray-200" />
    </div>

    <div className="flex min-w-0 flex-1 flex-col gap-3 pb-6">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
        <div className="text-sm text-gray-500">{hint}</div>
      </div>
      {children}
    </div>
  </section>
);

/** Bulleted list for the rail cards. */
export const Bullets = ({
  items,
  dot,
  className,
}: {
  items: ReactNode[];
  dot: string;
  className?: string;
}) => (
  <ul className="flex flex-col gap-2">
    {items.map((line, i) => (
      <li
        key={i}
        className={clsx("flex items-start gap-2 text-sm", className)}
      >
        <span
          aria-hidden
          className={clsx("mt-2 h-1.5 w-1.5 shrink-0 rounded-full", dot)}
        />
        <span className="min-w-0">{line}</span>
      </li>
    ))}
  </ul>
);
