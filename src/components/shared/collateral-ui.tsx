"use client";

import { ReactNode } from "react";
import { Menu, Skeleton } from "@mantine/core";
import clsx from "clsx";
import { motion } from "framer-motion";
import { More, SearchNormal1 } from "iconsax-reactjs";

import { EmptyState } from "./empty-state";

/* ────────────────────────────────────────────────────────────────────────
 * Shared UI kit for the collateral / financier surfaces. Mirrors the design
 * language of the warehouse-management + receipt-detail screens: gray-100
 * borders, layered card shadows, violet gradient accents, #344054 labels.
 * ──────────────────────────────────────────────────────────────────────── */

/** Mantine input classNames — fixes label/placeholder contrast app-wide. */
export const fieldClasses = {
  label: "!text-[12px] !font-semibold !text-[#344054] !mb-1",
  description: "!text-[11px] !text-[#667085]",
  input:
    "!h-10 !rounded-lg !border-[#E4E7EC] !text-[#101828] placeholder:!text-[#98A2B3] focus:!border-[#7a4cff] focus:!ring-2 focus:!ring-[#7a4cff]/15 !bg-white transition-shadow",
  required: "!text-[#D92D20]",
} as const;

export const textareaClasses = {
  ...fieldClasses,
  input:
    "!rounded-lg !border-[#E4E7EC] !text-[#101828] placeholder:!text-[#98A2B3] focus:!border-[#7a4cff] focus:!ring-2 focus:!ring-[#7a4cff]/15 !bg-white transition-shadow",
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

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "text-white bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)] hover:opacity-95 disabled:opacity-40",
  subtle:
    "text-[#344054] bg-white border border-[#D0D5DD] hover:bg-[#F9FAFB] disabled:opacity-40",
  danger:
    "text-[#D92D20] bg-white border border-[#FDA29B] hover:bg-[#FEF3F2] disabled:opacity-40",
  dangerSolid:
    "text-white bg-[#D92D20] hover:bg-[#B42318] shadow-[0_4px_12px_-4px_rgba(217,45,32,0.4)] disabled:opacity-40",
  // Borderless row actions — tinted pill appears only on hover.
  ghost:
    "text-[#475467] hover:text-[#5925DC] hover:bg-[#F4F3FF] disabled:opacity-40",
  ghostDanger: "text-[#D92D20] hover:bg-[#FEF3F2] disabled:opacity-40",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "px-2.5 py-1 text-xs rounded-md",
  md: "px-3.5 py-1.5 text-[13px] rounded-lg",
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
      "inline-flex items-center justify-center gap-2 font-semibold transition-all cursor-pointer disabled:cursor-not-allowed whitespace-nowrap",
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
    shadow="md"
    radius="md"
    width={190}
    transitionProps={{ transition: "pop-top-right", duration: 150 }}
  >
    <Menu.Target>
      <button
        type="button"
        aria-label="Row actions"
        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#98A2B3] hover:text-[#344054] hover:bg-[#F2F4F7] transition-colors cursor-pointer"
      >
        <More size={18} color="currentColor" className="rotate-90" />
      </button>
    </Menu.Target>
    <Menu.Dropdown className="!border-gray-100 !shadow-[0_12px_32px_-12px_rgba(16,24,40,0.2)]">
      {items.map((item) => (
        <Menu.Item
          key={item.label}
          leftSection={item.icon}
          disabled={item.disabled}
          onClick={item.onClick}
          className={clsx(
            "!text-sm !font-medium !rounded-md",
            item.danger
              ? "!text-[#D92D20] hover:!bg-[#FEF3F2]"
              : "!text-[#344054] hover:!bg-[#F4F3FF]",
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
    bg: "#ECFDF3",
    label,
  }),
  amber: (label: string): PillStyle => ({
    color: "#B54708",
    bg: "#FFFAEB",
    label,
  }),
  red: (label: string): PillStyle => ({ color: "#B42318", bg: "#FEF3F2", label }),
  gray: (label: string): PillStyle => ({
    color: "#475467",
    bg: "#F9FAFB",
    label,
  }),
  violet: (label: string): PillStyle => ({
    color: "#5925DC",
    bg: "#F4F3FF",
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
    <div className="flex items-center gap-0.5 bg-white border border-gray-200/70 rounded-lg p-0.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] w-fit overflow-x-auto">
      {tabs.map((tab) => {
        const isActive = active === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className={clsx(
              "relative px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors duration-200 cursor-pointer whitespace-nowrap",
              isActive ? "text-white" : "text-[#667085] hover:text-[#344054]",
            )}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-md bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_3px_10px_-4px_rgba(74,58,255,0.45)]"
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
                      ? "bg-white/20 text-white"
                      : "bg-[#F2F4F7] text-[#475467]",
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
      <SearchNormal1 size={14} color="#667085" />
    </span>
    <input
      type="text"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full h-10 pl-9 pr-3 text-sm rounded-lg border border-[#E5E7EB] bg-white text-[#101828] placeholder:text-[#98A2B3] outline-none transition-all duration-150 focus:border-[#A5B4FC] focus:ring-4 focus:ring-[#4F46E5]/10"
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
  <div className="w-full min-w-0 bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.08)] overflow-hidden">
    <div className="w-full min-w-0 overflow-x-auto">
      <table className="w-full" style={{ minWidth }}>
        <thead>
          <tr className="bg-gradient-to-r from-[#FBFAFF] via-[#F9FAFB] to-[#FBFAFF] border-b border-gray-100">
            {headers.map((h, i) => (
              <th
                key={i}
                className="py-3 px-4 text-left text-[11px] font-semibold uppercase tracking-wider text-[#667085] whitespace-nowrap"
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
  "border-b border-gray-100 last:border-b-0 hover:bg-[#FBFAFF]/70 transition-colors";
export const cellClass = "py-3.5 px-4 text-sm text-[#101828]";
export const cellMuted = "py-3.5 px-4 text-sm text-[#667085]";

/* ───── Loading / error / empty states ───── */

const SkeletonRows = ({ rows = 4 }: { rows?: number }) => (
  <div className="flex flex-col">
    <div className="flex items-center gap-6 px-5 py-3.5 bg-[#F9FAFB] border-b border-gray-100">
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
      <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <SkeletonRows rows={rows} />
      </div>
    );
  if (error)
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] py-10">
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
      <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] py-10">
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

export const PageHeader = ({
  eyebrow,
  title,
  subtitle,
  icon,
  actions,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: ReactNode;
  actions?: ReactNode;
}) => (
  <motion.section
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    className="relative overflow-hidden rounded-2xl p-5 text-white shadow-[0_14px_38px_-18px_rgba(40,30,160,0.45)]"
    style={{
      backgroundImage:
        "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
    }}
  >
    <div className="pointer-events-none absolute -top-20 -right-12 w-64 h-64 rounded-full bg-[#7a4cff]/30 blur-3xl" />
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-[0.06]"
      style={{
        backgroundImage:
          "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
        backgroundSize: "32px 32px",
      }}
    />
    <div className="relative flex items-start justify-between gap-4 flex-wrap">
      <div className="flex items-start gap-3">
        <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur flex-shrink-0">
          {icon}
        </span>
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95">
            {eyebrow}
          </span>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">
            {title}
          </h1>
          <p className="text-xs text-white/75 max-w-lg">{subtitle}</p>
        </div>
      </div>
      {actions && (
        <div className="flex items-center gap-3 flex-wrap">{actions}</div>
      )}
    </div>
  </motion.section>
);

/* ───── Drawer shell (gradient header + scrollable body + sticky footer) ───── */

export const DrawerShell = ({
  eyebrow,
  title,
  subtitle,
  icon,
  onClose,
  closeDisabled,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: ReactNode;
  onClose: () => void;
  closeDisabled?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}) => (
  <div className="flex flex-col h-full bg-[#FAFAFC]">
    <div
      className="relative px-4 py-4 text-white overflow-hidden flex-shrink-0"
      style={{
        backgroundImage:
          "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
      }}
    >
      <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-[#7a4cff]/30 blur-3xl" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur flex-shrink-0">
            {icon}
          </span>
          <div className="flex flex-col gap-0.5">
            <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2 py-0.5 rounded-full text-white/95">
              {eyebrow}
            </span>
            <h1 className="text-lg font-bold tracking-tight">{title}</h1>
            <p className="text-xs text-white/70 max-w-md leading-relaxed">
              {subtitle}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={closeDisabled}
          aria-label="Close"
          className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer transition-colors disabled:opacity-60 text-white text-lg leading-none font-light"
        >
          ✕
        </button>
      </div>
    </div>

    <div className="flex-1 overflow-y-auto">
      <div className="px-3 py-3 flex flex-col gap-3">{children}</div>
    </div>

    {footer && (
      <div className="flex-shrink-0 px-3 py-3 bg-white border-t border-gray-100 flex items-center justify-end gap-3">
        {footer}
      </div>
    )}
  </div>
);

/* ───── Section card (drawer/modal form grouping) ───── */

export const SectionCard = ({
  icon,
  iconColor,
  iconBg,
  tint,
  ring,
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
  <section
    className={clsx(
      "rounded-2xl ring-1 p-3.5 flex flex-col gap-3 bg-white",
      tint,
      ring,
    )}
  >
    <div className="flex items-center gap-2.5">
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
        <h3 className="text-sm font-semibold text-[#101828]">{title}</h3>
        {subtitle && <p className="text-xs text-[#667085]">{subtitle}</p>}
      </div>
    </div>
    {children}
  </section>
);

/* ───── One-time credentials card ───── */

export const CredentialsCard = ({
  email,
  temporaryPassword,
  copyControl,
}: {
  email: string;
  temporaryPassword: string;
  copyControl: ReactNode;
}) => (
  <div className="rounded-2xl ring-1 ring-[#FEDF89]/60 bg-[radial-gradient(120%_120%_at_100%_0%,#FFF6E1_0%,#FFFFFF_55%)] p-4 flex flex-col gap-3">
    <p className="text-sm font-semibold text-[#B54708]">
      One-time login credentials
    </p>
    <p className="text-xs text-[#667085] -mt-2">
      Shown only once — share them securely with the user.
    </p>
    <div className="rounded-xl border border-gray-100 bg-white divide-y divide-gray-100">
      <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
        <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
          Email
        </span>
        <span className="text-sm font-mono text-[#101828] truncate">
          {email}
        </span>
      </div>
      <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
        <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
          Password
        </span>
        <span className="text-sm font-mono text-[#101828]">
          {temporaryPassword}
        </span>
      </div>
    </div>
    <div className="flex items-center justify-end">{copyControl}</div>
  </div>
);
