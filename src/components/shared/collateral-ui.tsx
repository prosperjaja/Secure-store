"use client";

import { ReactNode } from "react";
import { CloseButton, Menu, Skeleton } from "@mantine/core";
import clsx from "clsx";
import { PageHeader as KitPageHeader } from "../ui/page";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  More,
  SearchNormal1,
  TickCircle,
  Warning2,
} from "iconsax-reactjs";

import type { SentLink, SentPasswordLink } from "../../api/types/auth";
import { formatDateTime } from "../../lib/format";
import { Button } from "../ui/mantine/button";
import { gray, semantic } from "../ui/tokens";
import { EmptyState } from "./empty-state";

/* ────────────────────────────────────────────────────────────────────────
 * Shared UI pieces for the collateral / financier surfaces: form field
 * classes, buttons, row menus, drawer + section shells. Calm fintech look:
 * white surfaces, gray hairlines, pine used sparingly.
 * ──────────────────────────────────────────────────────────────────────── */

/** Mantine input classNames, matching the themed inputs (40px, rounded-lg,
 *  gray-300 border, pine focus ring). Useful on inputs the theme doesn't
 *  reach (e.g. dates) and to keep older call sites consistent. */
export const fieldClasses = {
  label: "!text-sm !font-medium !text-gray-700 !mb-1.5",
  description: "!text-[13px] !text-gray-500",
  input:
    "!h-10 !rounded-lg !border-gray-300 !bg-white !text-sm !text-gray-900 placeholder:!text-gray-400 focus:!border-brand-400 focus:!ring-[3px] focus:!ring-brand-600/12 transition-shadow",
  required: "!text-danger-600",
} as const;

export const textareaClasses = {
  ...fieldClasses,
  input:
    "!rounded-lg !border-gray-300 !bg-white !text-sm !text-gray-900 placeholder:!text-gray-400 focus:!border-brand-400 focus:!ring-[3px] focus:!ring-brand-600/12 transition-shadow",
} as const;

/* ───── Buttons ───── */

type ButtonVariant =
  | "primary"
  | "subtle"
  | "danger"
  | "dangerSolid"
  | "ghost"
  | "ghostDanger";
type ButtonSize = "sm" | "md";

/* Mirrors the variants of `ui/mantine/button` so plain-button call sites
   look identical to the Mantine Button. */
const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "text-white bg-brand-600 border border-brand-700 shadow-xs hover:bg-brand-700 disabled:bg-gray-100 disabled:text-gray-400 disabled:border-gray-200 disabled:shadow-none",
  subtle:
    "text-gray-800 bg-white border border-gray-300 shadow-xs hover:bg-gray-50 hover:border-gray-400 disabled:text-gray-400 disabled:bg-gray-100 disabled:border-gray-200 disabled:shadow-none",
  danger:
    "text-danger-700 bg-white border border-gray-300 shadow-xs hover:bg-danger-50 hover:border-danger-300 disabled:text-gray-400 disabled:bg-gray-100 disabled:border-gray-200 disabled:shadow-none",
  dangerSolid:
    "text-white bg-danger-600 border border-danger-700 shadow-xs hover:bg-danger-700 disabled:bg-gray-100 disabled:text-gray-400 disabled:border-gray-200 disabled:shadow-none",
  // Borderless row actions — tinted background appears only on hover.
  ghost:
    "text-gray-700 border border-transparent hover:bg-gray-100 hover:text-gray-900 disabled:text-gray-400",
  ghostDanger:
    "text-danger-700 border border-transparent hover:bg-danger-50 disabled:text-gray-400",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px] rounded-lg",
  md: "h-10 px-4 text-sm rounded-lg",
};

export const ActionButton = ({
  variant = "primary",
  size = "md",
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) => (
  <button
    type="button"
    className={clsx(
      "inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40 focus-visible:ring-offset-2",
      BUTTON_VARIANTS[variant],
      BUTTON_SIZES[size],
      className,
    )}
    {...rest}
  >
    {children}
  </button>
);

/* ───── Row kebab menu ───── */

export interface RowMenuItem {
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

/** Three-dot overflow menu for table row actions. */
export const RowMenu = ({ items }: { items: RowMenuItem[] }) => (
  <Menu
    position="bottom-end"
    width={200}
  >
    <Menu.Target>
      <button
        type="button"
        aria-label="Row actions"
        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40"
      >
        <More size={18} color="currentColor" className="rotate-90" />
      </button>
    </Menu.Target>
    <Menu.Dropdown>
      {items.map((item) => (
        <Menu.Item
          key={item.label}
          leftSection={item.icon}
          disabled={item.disabled}
          onClick={item.onClick}
          className={clsx(
            "!text-sm !rounded-md",
            item.danger
              ? "!text-danger-700 hover:!bg-danger-50"
              : "!text-gray-800 hover:!bg-gray-100",
          )}
        >
          {item.label}
        </Menu.Item>
      ))}
    </Menu.Dropdown>
  </Menu>
);

/* ───── Status pill ───── */

export interface PillStyle {
  color: string;
  bg: string;
  label: string;
}

export const StatusPill = ({ style }: { style: PillStyle }) => (
  <span
    className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full ring-1 ring-inset whitespace-nowrap"
    style={{
      backgroundColor: style.bg,
      // 22 = ~13% alpha ring tint derived from the dot color
      boxShadow: `inset 0 0 0 1px ${style.color}22`,
    }}
  >
    <span
      className="w-1.5 h-1.5 rounded-full"
      style={{ backgroundColor: style.color }}
    />
    <span className="text-xs font-semibold" style={{ color: style.color }}>
      {style.label}
    </span>
  </span>
);

export const PILL = {
  green: (label: string): PillStyle => ({
    color: "#067647",
    bg: "#ecfdf3",
    label,
  }),
  amber: (label: string): PillStyle => ({
    color: "#b54708",
    bg: "#fffaeb",
    label,
  }),
  red: (label: string): PillStyle => ({ color: "#b42318", bg: "#fef3f2", label }),
  gray: (label: string): PillStyle => ({
    color: "#4f5853",
    bg: "#f7f8f7",
    label,
  }),
  violet: (label: string): PillStyle => ({
    color: "#125b4a",
    bg: "#eff8f5",
    label,
  }),
};

/* ───── Animated segment tabs (status filters) ───── */

export function PillTabs<K extends string>({
  tabs,
  active,
  onChange,
  layoutId,
}: {
  tabs: { key: K; label: string; count?: number }[];
  active: K;
  onChange: (key: K) => void;
  layoutId: string;
}) {
  return (
    <div className="flex items-center gap-0.5 bg-gray-100 rounded-lg p-0.5 w-fit max-w-full overflow-x-auto">
      {tabs.map((tab) => {
        const isActive = active === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className={clsx(
              "relative px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-200 cursor-pointer whitespace-nowrap",
              isActive ? "text-gray-900" : "text-gray-500 hover:text-gray-700",
            )}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-md bg-white shadow-xs"
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            )}
            <span className="relative z-10">
              {tab.label}
              {typeof tab.count === "number" && (
                <span
                  className={clsx(
                    "ml-1 inline-flex items-center justify-center px-1 rounded text-[10px] font-bold tabular-nums",
                    isActive
                      ? "bg-brand-50 text-brand-700"
                      : "bg-gray-200/70 text-gray-600",
                  )}
                >
                  {tab.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ───── Search input ───── */

export const SearchInput = ({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  className?: string;
}) => (
  <div className={clsx("relative", className)}>
    <span className="absolute inset-y-0 left-3 inline-flex items-center pointer-events-none">
      <SearchNormal1 size={14} color="#6b756f" />
    </span>
    <input
      type="text"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full h-10 pl-9 pr-3 text-sm rounded-lg border border-gray-200 bg-white text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-150 focus:border-brand-300 focus:ring-4 focus:ring-brand-600/10"
    />
  </div>
);

/* ───── Table shell ───── */

export const TableShell = ({
  headers,
  minWidth = 900,
  children,
  footer,
}: {
  headers: (string | ReactNode)[];
  minWidth?: number;
  children: ReactNode;
  footer?: ReactNode;
}) => (
  <div className="w-full min-w-0 bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
    <div className="w-full min-w-0 overflow-x-auto">
      <table className="w-full" style={{ minWidth }}>
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            {headers.map((h, i) => (
              <th
                key={i}
                className="py-2.5 px-4 text-left text-xs font-medium text-gray-500 whitespace-nowrap"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
    {footer}
  </div>
);

/** Standard row hover + divider treatment. */
export const rowClass =
  "border-b border-gray-100 last:border-b-0 hover:bg-gray-50 transition-colors";
export const cellClass = "py-3 px-4 text-sm text-gray-800";
export const cellMuted = "py-3 px-4 text-sm text-gray-500";

/* ───── Loading / error / empty states ───── */

const SkeletonRows = ({ rows = 4 }: { rows?: number }) => (
  <div className="flex flex-col">
    <div className="flex items-center gap-6 px-5 py-3.5 bg-gray-50 border-b border-gray-100">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} height={10} width={i === 0 ? 120 : 80} radius="xl" />
      ))}
    </div>
    {Array.from({ length: rows }).map((_, r) => (
      <div
        key={r}
        className="flex items-center gap-6 px-5 py-4 border-b border-gray-100 last:border-b-0"
      >
        <Skeleton height={14} width={130} radius="sm" />
        <Skeleton height={14} width={90} radius="sm" />
        <Skeleton height={14} width={110} radius="sm" />
        <Skeleton height={20} width={84} radius="xl" />
        <Skeleton height={26} width={72} radius="md" className="ml-auto" />
      </div>
    ))}
  </div>
);

export const ListState = ({
  loading,
  error,
  empty,
  emptyTitle,
  emptyMessage,
  emptyIcon,
  emptyAction,
  onRetry,
  rows,
}: {
  loading: boolean;
  error: boolean;
  empty: boolean;
  emptyTitle: string;
  emptyMessage: string;
  emptyIcon?: ReactNode;
  emptyAction?: ReactNode;
  onRetry: () => void;
  rows?: number;
}) => {
  if (loading)
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <SkeletonRows rows={rows} />
      </div>
    );
  if (error)
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-xs py-10">
        <EmptyState
          tone="error"
          title="Couldn't load this list"
          description="Something went wrong talking to the server."
          action={
            <ActionButton variant="subtle" size="sm" onClick={onRetry}>
              Try again
            </ActionButton>
          }
        />
      </div>
    );
  if (empty)
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-xs py-10">
        <EmptyState
          title={emptyTitle}
          description={emptyMessage}
          icon={emptyIcon}
          action={emptyAction}
        />
      </div>
    );
  return null;
};

/* ───── Page header ───── */

/** Legacy signature kept for existing screens; renders the calm kit header.
 *  `icon` is accepted but no longer drawn — titles carry the page. */
export const PageHeader = ({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  icon?: ReactNode;
  actions?: ReactNode;
}) => (
  <KitPageHeader
    eyebrow={eyebrow}
    title={title}
    description={subtitle}
    actions={actions}
  />
);

/* ───── Drawer shell (white header + scrollable body + sticky footer) ───── */

/** `icon` is accepted for compatibility but no longer drawn; the title
 *  carries the drawer. */
export const DrawerShell = ({
  eyebrow,
  title,
  subtitle,
  onClose,
  closeDisabled,
  onBack,
  backLabel = "Back",
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: ReactNode;
  onClose: () => void;
  closeDisabled?: boolean;
  /** A step back inside the drawer, e.g. to the receipt opened before. */
  onBack?: () => void;
  backLabel?: string;
  children: ReactNode;
  footer?: ReactNode;
}) => (
  <div className="flex h-full flex-col bg-gray-50">
    <header className="flex flex-shrink-0 items-start justify-between gap-3 border-b border-gray-200 bg-white px-4 py-4 sm:px-5">
      <div className="flex min-w-0 items-start gap-2">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label={backLabel}
            className="-ml-1.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30"
          >
            <ArrowLeft size={16} color={gray[600]} />
          </button>
        )}
        <div className="flex min-w-0 flex-col gap-0.5">
          {eyebrow && (
            <span className="text-xs font-medium text-brand-700">
              {eyebrow}
            </span>
          )}
          <h2 className="text-base font-semibold tracking-tight text-gray-900">
            {title}
          </h2>
          {subtitle && (
            <p className="max-w-md text-sm text-gray-500">{subtitle}</p>
          )}
        </div>
      </div>
      <CloseButton
        onClick={onClose}
        disabled={closeDisabled}
        aria-label="Close"
        size="md"
        radius="md"
        className="-mr-1 flex-shrink-0 !text-gray-500 hover:!bg-gray-100 hover:!text-gray-800"
      />
    </header>

    <div className="flex-1 overflow-y-auto">
      <div className="flex flex-col gap-4 px-4 py-4 sm:px-5 sm:py-5">
        {children}
      </div>
    </div>

    {footer && (
      <footer className="flex flex-shrink-0 flex-wrap items-center justify-end gap-2 border-t border-gray-200 bg-white px-4 py-3 sm:px-5">
        {footer}
      </footer>
    )}
  </div>
);

/* ───── Modal header / footer (for `padding={0}` Mantine modals) ───── */

/** White modal header: optional eyebrow, title, description, close button
 *  and a hairline divider. Sticks to the top while the body scrolls. */
export const ModalHeader = ({
  eyebrow,
  title,
  description,
  onClose,
  closeDisabled,
  closeLabel = "Close",
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  onClose?: () => void;
  closeDisabled?: boolean;
  closeLabel?: string;
}) => (
  <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-gray-200 bg-white px-5 py-4">
    <div className="flex min-w-0 flex-col gap-0.5">
      {eyebrow && (
        <span className="text-xs font-medium text-brand-700">{eyebrow}</span>
      )}
      <h2 className="text-base font-semibold tracking-tight text-gray-900">
        {title}
      </h2>
      {description && <p className="text-sm text-gray-500">{description}</p>}
    </div>
    {onClose && (
      <CloseButton
        onClick={onClose}
        disabled={closeDisabled}
        aria-label={closeLabel}
        size="md"
        radius="md"
        className="-mr-1 flex-shrink-0 !text-gray-500 hover:!bg-gray-100 hover:!text-gray-800"
      />
    )}
  </header>
);

/** Sticky modal footer with right-aligned actions. */
export const ModalFooter = ({ children }: { children: ReactNode }) => (
  <footer className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 border-t border-gray-200 bg-white px-5 py-4">
    {children}
  </footer>
);

/** Tinted inline notice (permission banners, warnings, hints). */
export const Notice = ({
  tone = "info",
  icon,
  title,
  children,
}: {
  tone?: "info" | "success" | "warning" | "danger" | "neutral";
  icon?: ReactNode;
  title?: ReactNode;
  children?: ReactNode;
}) => (
  <div
    className={clsx(
      "flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm",
      tone === "info" && "border-info-200 bg-info-50 text-info-700",
      tone === "success" && "border-success-200 bg-success-50 text-success-700",
      tone === "warning" && "border-warning-200 bg-warning-50 text-warning-800",
      tone === "danger" && "border-danger-200 bg-danger-50 text-danger-700",
      tone === "neutral" && "border-gray-200 bg-gray-50 text-gray-700",
    )}
  >
    {icon && <span className="mt-0.5 inline-flex flex-shrink-0">{icon}</span>}
    <div className="flex min-w-0 flex-col gap-0.5">
      {title && <span className="font-medium">{title}</span>}
      {children && <div className="opacity-90">{children}</div>}
    </div>
  </div>
);

/* ───── Section card (drawer/modal form grouping) ───── */

/** Titled white group inside drawers and modals. `tint` and `ring` are
 *  accepted for compatibility but ignored: every section uses the same
 *  hairline card so drawers read as one surface. */
export const SectionCard = ({
  icon,
  iconColor,
  iconBg,
  title,
  subtitle,
  children,
}: {
  icon: ReactNode;
  iconColor: string;
  iconBg: string;
  tint: string;
  ring: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-xs sm:p-5">
    <div className="flex items-center gap-3">
      <span
        className={clsx(
          "inline-flex items-center justify-center w-8 h-8 rounded-lg flex-shrink-0",
          iconBg,
        )}
        style={{ color: iconColor }}
      >
        {icon}
      </span>
      <div className="flex flex-col">
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
        {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
      </div>
    </div>
    {children}
  </section>
);

/* ───── Link to set a password ───── */

/**
 * Where the link to set a password went, for an account someone else made
 * or reset (SEC-09): nobody but its owner sees a password. When the email
 * couldn't be sent it says so, with "Send link again" where there's a way.
 */
export const PasswordLinkNotice = ({
  link,
  onResend,
  resending,
}: {
  /** Null when the email couldn't be sent. */
  link: SentLink | SentPasswordLink | null;
  onResend?: () => void;
  resending?: boolean;
}) =>
  link ? (
    <Notice
      tone="success"
      icon={
        <TickCircle size={16} color={semantic.success[700]} variant="Bold" />
      }
      title="Email sent"
    >
      We&apos;ve emailed them a link to set{" "}
      {"purpose" in link && link.purpose === "RESET"
        ? "a new password"
        : "their password"}
      , to <span className="break-words font-medium">{link.sentTo}</span>. It
      works until {formatDateTime(link.expiresAt)}.
    </Notice>
  ) : (
    <Notice
      tone="warning"
      icon={<Warning2 size={16} color={semantic.warning[700]} />}
      title="The email couldn't be sent"
    >
      <div className="flex flex-col items-start gap-2">
        They can&apos;t sign in until they get a link to set their password.
        {onResend && (
          <Button
            variant="default"
            size="xs"
            loading={resending}
            onClick={onResend}
          >
            Send link again
          </Button>
        )}
      </div>
    </Notice>
  );

/* ───── Sign-in details card ───── */

/** The hand-off for an account someone else made: its sign-in email, and
 *  where the link to set its password went. Nothing here is secret. */
export const CredentialsCard = ({
  email,
  link,
  onResend,
  resending,
  copyControl,
}: {
  email: string;
  /** Null when the email couldn't be sent. */
  link: SentLink | null;
  onResend?: () => void;
  resending?: boolean;
  copyControl: ReactNode;
}) => (
  <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
    <div className="flex flex-col gap-0.5">
      <p className="text-sm font-semibold text-gray-900">Sign-in details</p>
      <p className="text-sm text-gray-600">
        They sign in with this email once they&apos;ve set their password.
      </p>
    </div>
    <dl className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
      <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
        <dt className="text-xs font-medium text-gray-500">Login email</dt>
        <dd className="min-w-0 break-all font-mono text-sm text-gray-900">
          {email}
        </dd>
      </div>
    </dl>
    <div className="flex items-center justify-end">{copyControl}</div>
    <PasswordLinkNotice link={link} onResend={onResend} resending={resending} />
  </div>
);
