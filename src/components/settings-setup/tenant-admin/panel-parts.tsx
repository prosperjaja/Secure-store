"use client";

import { ReactNode } from "react";
import { CloseButton } from "@mantine/core";

/**
 * Shared building blocks for the tenant-admin settings panels and their
 * modals, so every surface in this folder has the same header, footer and
 * section rhythm.
 */

/** Title row for a settings panel (sits inside the settings tab body). */
export const PanelHeader = ({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) => (
  <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
    <div className="flex min-w-0 flex-col gap-0.5">
      <h2 className="text-base font-semibold tracking-tight text-gray-900">
        {title}
      </h2>
      {description && (
        <p className="max-w-2xl text-sm text-gray-500">{description}</p>
      )}
    </div>
    {actions && (
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {actions}
      </div>
    )}
  </header>
);

/** Modal header: title + description, with a close button. */
export const ModalHeader = ({
  title,
  description,
  onClose,
  closeDisabled,
}: {
  title: ReactNode;
  description?: ReactNode;
  onClose: () => void;
  closeDisabled?: boolean;
}) => (
  <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4 sm:px-6">
    <div className="flex min-w-0 flex-col gap-0.5">
      <h2 className="text-base font-semibold tracking-tight text-gray-900">
        {title}
      </h2>
      {description && <p className="text-sm text-gray-500">{description}</p>}
    </div>
    <CloseButton
      onClick={onClose}
      disabled={closeDisabled}
      aria-label="Close"
      size="md"
      className="-mr-1 shrink-0"
    />
  </div>
);

/** Modal footer: right-aligned actions on a hairline. */
export const ModalFooter = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col-reverse gap-2 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-6">
    {children}
  </div>
);

/** Sentence-case section label inside a modal form. */
export const FormSection = ({
  title,
  description,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-3">
    <div className="flex flex-col gap-0.5">
      <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      {description && <p className="text-sm text-gray-500">{description}</p>}
    </div>
    {children}
  </section>
);

/**
 * NumberInput isn't covered by the theme's input styles; mirror the themed
 * TextInput/Select field (40px, gray-300 hairline, brand focus, 6px label gap).
 */
export const numberInputClassNames = {
  root: "flex flex-col gap-1.5",
  label: "mb-0 text-sm leading-5 font-medium text-gray-700",
  description: "mt-0 text-[13px] leading-[18px] text-gray-500",
  error: "mt-0 text-[13px] leading-[18px]",
  input:
    "h-10 rounded-lg border-gray-300 text-sm tabular-nums focus:border-brand-700",
};
