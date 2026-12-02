"use client";

import clsx from "clsx";
import { TickCircle } from "iconsax-reactjs";

export interface RailStep {
  title: string;
  subtitle?: string;
}

const Circle = ({
  n,
  state,
}: {
  n: number;
  state: "done" | "active" | "upcoming";
}) => (
  <span
    className={clsx(
      "relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums",
      state === "upcoming"
        ? "bg-gray-100 text-gray-500"
        : "bg-brand-600 text-white",
      state === "active" && "ring-4 ring-brand-600/15"
    )}
  >
    {state === "done" ? (
      <TickCircle size={18} color="#fff" variant="Bold" />
    ) : (
      n
    )}
  </span>
);

const stateOf = (i: number, current: number) =>
  i + 1 < current ? "done" : i + 1 === current ? "active" : "upcoming";

/**
 * Wizard progress. `vertical` is the left rail on wide pages; `horizontal`
 * sits above the step on narrow screens and inside drawers.
 * `current` is 1-based.
 */
export const StepRail = ({
  steps,
  current,
  orientation = "vertical",
  className,
  onStepClick,
}: {
  steps: RailStep[];
  current: number;
  orientation?: "vertical" | "horizontal";
  className?: string;
  /** Makes completed steps clickable (1-based step number). */
  onStepClick?: (step: number) => void;
}) => {
  if (orientation === "horizontal") {
    const active = steps[Math.min(current, steps.length) - 1];
    return (
      <nav aria-label="Progress" className={clsx("flex flex-col gap-3", className)}>
        <ol className="flex items-center">
          {steps.map((s, i) => {
            const state = stateOf(i, current);
            return (
              <li
                key={s.title}
                aria-current={state === "active" ? "step" : undefined}
                className={clsx(
                  "flex items-center",
                  i < steps.length - 1 && "flex-1"
                )}
              >
                <span className="flex items-center gap-2">
                  <Circle n={i + 1} state={state} />
                  <span
                    className={clsx(
                      "hidden whitespace-nowrap text-sm font-medium xl:inline",
                      state === "upcoming" ? "text-gray-500" : "text-gray-900"
                    )}
                  >
                    {s.title}
                  </span>
                </span>
                {i < steps.length - 1 && (
                  <span
                    aria-hidden
                    className={clsx(
                      "mx-2 h-0.5 min-w-4 flex-1 rounded-full",
                      i + 1 < current ? "bg-brand-600" : "bg-gray-200"
                    )}
                  />
                )}
              </li>
            );
          })}
        </ol>
        {active && (
          <p className="text-sm text-gray-500 xl:hidden">
            <span className="font-medium text-gray-900">
              Step {Math.min(current, steps.length)} of {steps.length}
            </span>{" "}
            · {active.title}
          </p>
        )}
      </nav>
    );
  }

  return (
    <nav aria-label="Progress" className={className}>
      <ol className="flex flex-col">
        {steps.map((s, i) => {
          const state = stateOf(i, current);
          const last = i === steps.length - 1;
          return (
            <li
              key={s.title}
              aria-current={state === "active" ? "step" : undefined}
              className="relative pb-6 last:pb-0"
            >
              {!last && (
                <span
                  aria-hidden
                  className={clsx(
                    "absolute left-4 top-9 bottom-1 w-0.5 -translate-x-1/2 rounded-full",
                    i + 1 < current ? "bg-brand-600" : "bg-gray-200"
                  )}
                />
              )}
              {(() => {
                const body = (
                  <>
                    <Circle n={i + 1} state={state} />
                    <span className="flex flex-col gap-0.5 pt-1 text-left">
                      <span
                        className={clsx(
                          "text-sm font-medium",
                          state === "upcoming"
                            ? "text-gray-500"
                            : "text-gray-900"
                        )}
                      >
                        {s.title}
                      </span>
                      {s.subtitle && (
                        <span className="text-xs text-gray-500">
                          {s.subtitle}
                        </span>
                      )}
                    </span>
                  </>
                );
                return onStepClick && state === "done" ? (
                  <button
                    type="button"
                    onClick={() => onStepClick(i + 1)}
                    className="-m-1 flex gap-3 rounded-lg p-1 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30"
                  >
                    {body}
                  </button>
                ) : (
                  <div className="flex gap-3">{body}</div>
                );
              })()}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
