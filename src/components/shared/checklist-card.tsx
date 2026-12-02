"use client";

import Link from "next/link";
import { CloseButton, Tooltip } from "@mantine/core";
import { ArrowRight2, TickCircle } from "iconsax-reactjs";
import { ReactNode, useEffect, useState } from "react";

import { brand, gray } from "../ui/tokens";

export interface ChecklistItem {
  key: string;
  label: string;
  /** Why it matters, in a line. */
  hint: string;
  done: boolean;
  href: string;
  /** The link's words, e.g. "Add a policy". */
  cta: string;
}

const readDismissed = (key: string) => {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
};

const writeDismissed = (key: string) => {
  try {
    window.localStorage.setItem(key, "1");
  } catch {
    // Private mode or blocked storage: it just comes back next visit.
  }
};

/**
 * A short list of things still to do, with a progress bar, each linking
 * where it gets done. Hidden once everything's done, or once dismissed on
 * this browser (`storageKey`).
 */
export const ChecklistCard = ({
  icon,
  title,
  description,
  items,
  storageKey,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  items: ChecklistItem[];
  storageKey: string;
}) => {
  // Starts hidden: storage is only readable after mount, and a card that
  // flashes then vanishes is worse than one that appears.
  const [dismissed, setDismissed] = useState(true);
  useEffect(() => setDismissed(readDismissed(storageKey)), [storageKey]);

  const doneCount = items.filter((i) => i.done).length;
  if (dismissed || items.length === 0 || doneCount === items.length) {
    return null;
  }
  const pct = Math.round((doneCount / items.length) * 100);
  // What's left first, in the order given.
  const ordered = [...items.filter((i) => !i.done), ...items.filter((i) => i.done)];

  return (
    <section
      aria-label={title}
      className="animate-fade-up relative overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-xs"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand-100/50 blur-3xl"
      />
      <div className="relative flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 shadow-sm">
            {icon}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h2 className="text-base font-semibold tracking-tight text-gray-900">
              {title}
            </h2>
            <p className="text-sm text-gray-500">{description}</p>
          </div>
          <Tooltip label="Hide this list" withArrow>
            <CloseButton
              aria-label={`Hide "${title}"`}
              onClick={() => {
                writeDismissed(storageKey);
                setDismissed(true);
              }}
              radius="md"
            />
          </Tooltip>
        </div>

        <div className="flex items-center gap-3">
          <div
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100"
            role="progressbar"
            aria-label={`${doneCount} of ${items.length} done`}
            aria-valuemin={0}
            aria-valuemax={items.length}
            aria-valuenow={doneCount}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700 transition-[width] duration-700 ease-out motion-reduce:transition-none"
              style={{ width: `${Math.max(pct, 4)}%` }}
            />
          </div>
          <span className="shrink-0 text-xs font-medium text-gray-500 tabular-nums">
            {doneCount} of {items.length} done
          </span>
        </div>

        <ul className="flex flex-col divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-100">
          {ordered.map((item) => (
            <li
              key={item.key}
              className="flex flex-wrap items-center gap-x-3 gap-y-2 bg-white px-3.5 py-3"
            >
              {item.done ? (
                <TickCircle
                  size={20}
                  color={brand[600]}
                  variant="Bold"
                  className="shrink-0"
                />
              ) : (
                <span
                  aria-hidden
                  className="h-5 w-5 shrink-0 rounded-full border-2 border-dashed border-gray-300"
                />
              )}
              {/* On phones the label takes the row and its link drops
                  below it; from sm they share the row. */}
              <div className="flex min-w-0 flex-[1_1_calc(100%-2rem)] flex-col sm:flex-1">
                <span
                  className={
                    item.done
                      ? "text-sm font-medium text-gray-400 line-through decoration-gray-300"
                      : "text-sm font-medium text-gray-900"
                  }
                >
                  {item.label}
                  <span className="sr-only">{item.done ? " (done)" : ""}</span>
                </span>
                {!item.done && (
                  <span className="text-xs text-gray-500">{item.hint}</span>
                )}
              </div>
              {!item.done && (
                <Link
                  href={item.href}
                  className="group ml-6 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-brand-700 hover:bg-brand-50 sm:ml-0"
                >
                  {item.cta}
                  <ArrowRight2
                    size={14}
                    color={gray[500]}
                    className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                  />
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
