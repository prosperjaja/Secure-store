"use client";

import clsx from "clsx";
import { DateInput, DateInputProps } from "@mantine/dates";
import { useEffect, useRef, useState } from "react";
import type { ComponentType, ReactNode } from "react";

import { brand } from "../../ui/tokens";
import { notifyInfo } from "../../../lib/notifications";

interface SectionHeadingProps {
  icon?: ComponentType<{ size?: number; color?: string; variant?: "Bold" }>;
  title: string;
  subtitle?: string;
  /** @deprecated Ignored — kept so existing call sites compile. */
  grad?: string;
}

/** Step section heading: quiet brand icon chip, title and one-line hint. */
export const SectionHeading = ({
  icon: Icon,
  title,
  subtitle,
}: SectionHeadingProps) => (
  <div className="flex items-center gap-3">
    {Icon && (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50">
        <Icon size={16} color={brand[700]} />
      </span>
    )}
    <div className="flex min-w-0 flex-col">
      <h3 className="text-base font-semibold text-gray-900">{title}</h3>
      {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
    </div>
  </div>
);

/** White bordered group of fields inside a wizard step. */
export const FORM_CARD = "rounded-xl border border-gray-200 bg-white p-5";

/** Two-up field grid that collapses to one column on phones. */
export const FIELD_GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2";

/** Mantine date field (inherits the global input theme). */
export const FormDateInput = (props: DateInputProps) => (
  <DateInput
    valueFormat="DD/MM/YYYY"
    placeholder="Select date"
    clearable
    popoverProps={{ withinPortal: true }}
    // DateInput isn't in the shared Mantine theme yet; match the 40px
    // height of the themed text inputs it sits beside.
    classNames={{ input: "!h-10" }}
    {...props}
  />
);

/** Nigerian bank account numbers (NUBAN) have exactly 10 digits. */
export const ACCOUNT_NUMBER_DIGITS = 10;

/* ─────────────────────────── Field errors ──────────────────────────── */

/** Inline errors from a step's checks, keyed by field. */
export type FieldErrors = Partial<Record<string, string>>;

/** A field showing an error that can take focus: a Mantine input, or a
 *  control flagged by hand. */
const INVALID_FIELD =
  '[aria-invalid="true"]:not(:disabled), [data-invalid="true"]:not(:disabled)';

/** Transitions that move fields about, such as a director card opening. */
const LAYOUT_TRANSITIONS = new Set(["grid-template-rows", "height"]);

/**
 * After a Continue that found errors, takes the WM to the first one: once
 * the error render lands (and any card it opened has finished growing), it
 * focuses the first invalid field inside `formRef` and scrolls it into
 * view. `attempts` counts those Continues.
 */
export const useFocusFirstInvalid = () => {
  const formRef = useRef<HTMLDivElement>(null);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    const form = formRef.current;
    if (!attempts || !form) return;
    let cancelled = false;
    const growing = (form.getAnimations?.({ subtree: true }) ?? []).filter(
      (a) => LAYOUT_TRANSITIONS.has((a as CSSTransition).transitionProperty)
    );
    Promise.all(growing.map((a) => a.finished.catch(() => null))).then(() => {
      const field = form.querySelector<HTMLElement>(INVALID_FIELD);
      if (cancelled || !field) return;
      field.focus({ preventScroll: true });
      field.scrollIntoView({
        block: "center",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
          .matches
          ? "auto"
          : "smooth",
      });
    });
    return () => {
      cancelled = true;
    };
  }, [attempts]);

  return {
    formRef,
    attempts,
    focusFirstInvalid: () => setAttempts((n) => n + 1),
  };
};

/** The toast that goes with inline errors: it points to the fields. */
export const notifyFieldErrors = (errors: FieldErrors) => {
  const count = Object.keys(errors).length;
  notifyInfo(
    "Check the highlighted fields.",
    count === 1 ? "1 field needs attention" : `${count} fields need attention`
  );
};

/* ─────────────────────────── Wizard chrome ─────────────────────────── */

/** Drawer header: title, one-line description, optional extra content. */
export const WizardHeader = ({
  title,
  description,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) => (
  <div className="border-b border-gray-100 px-4 py-5 sm:px-6">
    {/* pr-10 clears the drawer's close button. */}
    <h2 className="pr-10 text-lg font-semibold tracking-tight text-gray-900">
      {title}
    </h2>
    {description && (
      <p className="mt-1 pr-10 text-sm text-gray-500">{description}</p>
    )}
    {children && <div className="mt-5 flex flex-col gap-4">{children}</div>}
  </div>
);

export interface WizardStep {
  number: number;
  title: string;
  desc?: string;
}

/**
 * Step rail: numbered circles (brand when active/complete, gray when
 * upcoming) joined by a hairline. Labels show from `lg`; narrower widths get a
 * single "Step n of N · title" line instead.
 */
export const WizardStepper = ({
  steps,
  current,
}: {
  steps: WizardStep[];
  current: number;
}) => {
  const active = steps.find((s) => s.number === current);
  return (
    <div className="border-b border-gray-100 px-4 py-4 sm:px-6">
      <ol className="flex items-center">
        {steps.map((step, index) => {
          const done = current > step.number;
          const isActive = current === step.number;
          return (
            <li
              key={step.number}
              aria-current={isActive ? "step" : undefined}
              className={clsx(
                "flex min-w-0 items-center",
                index < steps.length - 1 && "flex-1"
              )}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={clsx(
                    "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                    done && "bg-brand-600 text-white",
                    isActive && "bg-brand-600 text-white ring-4 ring-brand-100",
                    !done && !isActive && "bg-gray-100 text-gray-500"
                  )}
                >
                  {done ? (
                    <svg
                      aria-hidden
                      width="14"
                      height="14"
                      viewBox="0 0 16 16"
                      fill="none"
                    >
                      <path
                        d="M13.3 4 6 11.3 2.7 8"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    step.number
                  )}
                </span>
                <span
                  className={clsx(
                    "hidden min-w-0 truncate text-sm lg:block",
                    isActive
                      ? "font-medium text-gray-900"
                      : done
                        ? "text-gray-700"
                        : "text-gray-500"
                  )}
                >
                  {step.title}
                </span>
              </div>
              {index < steps.length - 1 && (
                <span
                  aria-hidden
                  className={clsx(
                    "mx-3 h-px min-w-4 flex-1",
                    done ? "bg-brand-600" : "bg-gray-200"
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
      {active && (
        <p className="mt-3 text-sm text-gray-500 lg:hidden">
          Step {current} of {steps.length} ·{" "}
          <span className="font-medium text-gray-900">{active.title}</span>
        </p>
      )}
    </div>
  );
};

/** Scrollable body between the stepper and the sticky footer. */
export const WizardBody = ({ children }: { children: ReactNode }) => (
  <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">{children}</div>
);

/** Sticky footer: secondary action on the left, primary on the right. */
export const WizardFooter = ({
  left,
  right,
  hint,
}: {
  left?: ReactNode;
  right: ReactNode;
  hint?: ReactNode;
}) => (
  <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-gray-100 bg-white px-4 py-4 sm:px-6">
    <div>{left}</div>
    <div className="flex items-center gap-3">
      {hint && (
        <span className="hidden text-xs text-gray-500 tabular-nums sm:block">
          {hint}
        </span>
      )}
      {right}
    </div>
  </div>
);

/**
 * Segmented choice (radio group) used for the drawer's top-level switches
 * such as "New client / Existing client".
 */
export function Segmented<K extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string;
  options: { key: K; label: string; hint?: string }[];
  value: K;
  onChange: (next: K) => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid w-full grid-cols-2 gap-1 rounded-lg bg-gray-100 p-1 sm:inline-grid sm:w-auto"
    >
      {options.map((o) => {
        const active = o.key === value;
        return (
          <button
            key={o.key}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(o.key)}
            className={clsx(
              "flex flex-col items-start rounded-md px-3 py-1.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
              active
                ? "bg-white shadow-xs"
                : "hover:bg-white/60"
            )}
          >
            <span
              className={clsx(
                "text-sm font-medium",
                active ? "text-gray-900" : "text-gray-600"
              )}
            >
              {o.label}
            </span>
            {o.hint && (
              <span className="text-xs text-gray-500">{o.hint}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
