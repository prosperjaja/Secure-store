"use client";

import clsx from "clsx";
import { Calendar, Clock } from "iconsax-reactjs";

import { ListingEnd } from "./trade-helpers";

/** When a listing ends; amber once it's within 3 days. */
export const EndChip = ({ end }: { end: ListingEnd }) => (
  <span
    title={end.relative ? `Ends ${end.full}` : undefined}
    className={clsx(
      "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
      end.soon
        ? "bg-warning-50 text-warning-700 ring-warning-200"
        : end.ended
          ? "bg-gray-100 text-gray-500 ring-gray-200"
          : "bg-white text-gray-600 ring-gray-200"
    )}
  >
    {end.soon ? (
      <Clock size={12} color="currentColor" variant="Bold" />
    ) : (
      <Calendar size={12} color="currentColor" />
    )}
    {end.label}
  </span>
);
