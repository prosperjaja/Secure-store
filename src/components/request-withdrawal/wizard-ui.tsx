"use client";

import clsx from "clsx";
import { ReactNode } from "react";
import { InfoCircle } from "iconsax-reactjs";

import { gray, semantic } from "../ui/tokens";

/** Title row at the top of a wizard step. */
export const StepHeading = ({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div className="flex min-w-0 flex-col gap-1">
      <h2 className="text-base font-semibold tracking-tight text-gray-900">
        {title}
      </h2>
      {description && <p className="text-sm text-gray-500">{description}</p>}
    </div>
    {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
  </div>
);

/** White surface for a step's form or summary. */
export const StepCard = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div
    className={clsx(
      "flex min-w-0 flex-col gap-5 rounded-xl border border-gray-200 bg-white p-5 shadow-xs",
      className
    )}
  >
    {children}
  </div>
);

const NOTICE = {
  info: {
    box: "border-info-200 bg-info-50",
    title: "text-info-700",
    icon: semantic.info[700],
  },
  warning: {
    box: "border-warning-200 bg-warning-50",
    title: "text-warning-700",
    icon: semantic.warning[700],
  },
  neutral: {
    box: "border-gray-200 bg-gray-50",
    title: "text-gray-900",
    icon: gray[500],
  },
} as const;

/** Inline callout for fee and policy context. */
export const Notice = ({
  tone = "neutral",
  title,
  children,
}: {
  tone?: keyof typeof NOTICE;
  title: ReactNode;
  children?: ReactNode;
}) => {
  const t = NOTICE[tone];
  return (
    <div className={clsx("flex items-start gap-3 rounded-lg border p-3.5", t.box)}>
      <InfoCircle
        size={18}
        color={t.icon}
        variant="Bold"
        className="mt-px shrink-0"
      />
      <div className="flex flex-col gap-0.5">
        <p className={clsx("text-sm font-medium", t.title)}>{title}</p>
        {children && <p className="text-sm text-gray-600">{children}</p>}
      </div>
    </div>
  );
};

/** Back on the left, primary on the right. */
export const StepFooter = ({
  back,
  primary,
}: {
  back?: ReactNode;
  primary?: ReactNode;
}) => (
  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
    <div>{back}</div>
    <div className="flex flex-col gap-2 sm:flex-row">{primary}</div>
  </div>
);
