"use client";

import clsx from "clsx";
import { Box1 } from "iconsax-reactjs";
import React from "react";
import { gray, semantic } from "../ui/tokens";

type Tone = "neutral" | "error";

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  tone?: Tone;
  className?: string;
  compact?: boolean;
}

const TONE_STYLES: Record<
  Tone,
  { circle: string; iconColor: string; titleColor: string }
> = {
  neutral: {
    circle: "bg-gray-100",
    iconColor: gray[500],
    titleColor: "text-gray-900",
  },
  error: {
    circle: "bg-danger-50",
    iconColor: semantic.danger[700],
    titleColor: "text-gray-900",
  },
};

/** Quiet placeholder for empty lists and failed loads. */
export const EmptyState = ({
  title,
  description,
  icon,
  action,
  tone = "neutral",
  className,
  compact = false,
}: EmptyStateProps) => {
  const styles = TONE_STYLES[tone];
  const defaultIcon = <Box1 size={20} color={styles.iconColor} />;

  return (
    <div
      className={clsx(
        "flex flex-col items-center justify-center gap-3 text-center",
        compact ? "px-4 py-6" : "px-6 py-12",
        className
      )}
    >
      <span
        className={clsx(
          "inline-flex h-10 w-10 items-center justify-center rounded-full",
          styles.circle
        )}
      >
        {icon ?? defaultIcon}
      </span>

      <div className="flex max-w-[340px] flex-col gap-1">
        <h3 className={clsx("text-sm font-semibold", styles.titleColor)}>
          {title}
        </h3>
        {description && (
          <p className="text-sm text-gray-500">{description}</p>
        )}
      </div>

      {action && <div className="mt-1">{action}</div>}
    </div>
  );
};
