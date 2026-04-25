"use client";

import clsx from "clsx";
import { Box1 } from "iconsax-reactjs";
import React from "react";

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
  { ring: string; glow: string; iconColor: string; titleColor: string }
> = {
  neutral: {
    ring: "bg-[#EEF2FF] ring-[#E0E7FF]",
    glow: "bg-[#F8FAFF]",
    iconColor: "#4A3AFF",
    titleColor: "text-[#101828]",
  },
  error: {
    ring: "bg-[#FEE4E2] ring-[#FECDCA]",
    glow: "bg-[#FEF3F2]",
    iconColor: "#D92D20",
    titleColor: "text-[#B42318]",
  },
};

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
  const defaultIcon = <Box1 size={22} color={styles.iconColor} variant="Bold" />;

  return (
    <div
      className={clsx(
        "flex flex-col items-center justify-center text-center gap-3",
        compact ? "py-6 px-4" : "py-10 px-6",
        className
      )}
    >
      <span className="relative flex items-center justify-center">
        <span
          aria-hidden
          className={clsx(
            "absolute inline-flex h-16 w-16 rounded-full opacity-70",
            styles.glow
          )}
        />
        <span
          className={clsx(
            "relative inline-flex h-11 w-11 items-center justify-center rounded-full ring-4",
            styles.ring
          )}
        >
          {icon ?? defaultIcon}
        </span>
      </span>

      <div className="flex flex-col gap-1 max-w-[320px]">
        <h3 className={clsx("text-sm font-semibold", styles.titleColor)}>
          {title}
        </h3>
        {description && (
          <p className="text-xs text-[#667085] leading-relaxed">{description}</p>
        )}
      </div>

      {action && <div className="mt-1">{action}</div>}
    </div>
  );
};
