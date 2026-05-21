"use client";

import { DateInput, DateInputProps } from "@mantine/dates";
import type { ComponentType } from "react";

interface SectionHeadingProps {
  icon: ComponentType<{ size?: number; color?: string; variant?: "Bold" }>;
  title: string;
  subtitle?: string;
  grad?: string;
}

/** Consistent step section heading with a gradient icon chip. */
export const SectionHeading = ({
  icon: Icon,
  title,
  subtitle,
  grad = "from-[#3850d9] to-[#7a4cff]",
}: SectionHeadingProps) => (
  <div className="flex items-center gap-3">
    <span
      className={`inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br ${grad} shadow-[0_8px_18px_-8px_rgba(56,80,217,0.6)] ring-1 ring-inset ring-white/30 shrink-0`}
    >
      <Icon size={18} color="#fff" variant="Bold" />
    </span>
    <div className="flex flex-col">
      <h3 className="text-base font-semibold text-[#101828]">{title}</h3>
      {subtitle && (
        <p className="text-xs text-[#667085]">{subtitle}</p>
      )}
    </div>
  </div>
);

/** Mantine date field, themed to match the form's text inputs. */
export const FormDateInput = (props: DateInputProps) => (
  <DateInput
    valueFormat="DD/MM/YYYY"
    placeholder="Select date"
    clearable
    popoverProps={{ withinPortal: true }}
    classNames={{ input: "!h-[42px] !rounded-lg" }}
    {...props}
  />
);
