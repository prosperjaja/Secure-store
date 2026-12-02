"use client";

import { ButtonHTMLAttributes, ReactNode, useState } from "react";
import { Skeleton } from "@mantine/core";
import clsx from "clsx";
import {
  Add,
  Bank,
  Edit2,
  EmptyWallet,
  MessageText1,
  ReceiptText,
  ShieldTick,
} from "iconsax-reactjs";

import { Button } from "../../ui/mantine/button";
import { CountUp } from "../../ui/count-up";
import { StatusBadge } from "../../ui/status-badge";
import { brand, semantic } from "../../ui/tokens";
import {
  PAYMENT_LIMITS,
  PaymentDestination,
  WarehousePaymentAccount,
  formatPaymentAmount,
  groupAccountNumber,
} from "../../../api/types/payment-settings";

/**
 * Building blocks for Settings → Payments: the bank account card, the
 * compact account line used in lists and modals, the handling fee tile.
 */

/**
 * `value` as it was when the modal opened. The modal keeps showing it while
 * open and while it fades out, even as the data behind it refreshes (a save
 * that changes the very thing on screen, or a background refetch).
 */
export function useOpenedSnapshot<T>(opened: boolean, value: T): T {
  const [snap, setSnap] = useState({ opened, value });
  if (opened && !snap.opened) {
    setSnap({ opened, value });
    return value;
  }
  if (!opened && snap.opened) setSnap({ opened, value: snap.value });
  return snap.value;
}

/** "Kano, Ikeja and Apapa"; past `max` names, "… and 2 more". */
export const listNames = (names: string[], max = 3): string => {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length > max) {
    return `${names.slice(0, max).join(", ")} and ${names.length - max} more`;
  }
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
};

/** A typed-so-far account number over a dotted mask: "012 34• ••••". */
const maskAccountNumber = (digits: string) =>
  digits.length > PAYMENT_LIMITS.accountNumberDigits
    ? digits
    : digits
        .padEnd(PAYMENT_LIMITS.accountNumberDigits, "•")
        .replace(/^(.{3})(.{3})(.{4})$/, "$1 $2 $3");

/* ───────────────────────── Bank account card ───────────────────────── */

type CardAccount = {
  bankName?: string | null;
  accountNumber?: string | null;
  accountName?: string | null;
  instructions?: string | null;
};

/**
 * A bank account that looks like one: deep pine card, bank on top, the
 * account number grouped for reading, then the name and any instructions.
 * `preview` shows placeholders for what isn't filled in yet.
 */
export const BankAccountCard = ({
  account,
  eyebrow,
  footer,
  preview = false,
}: {
  account: CardAccount;
  eyebrow: ReactNode;
  /** Bottom row under a hairline, e.g. usage on the left, actions right. */
  footer?: ReactNode;
  preview?: boolean;
}) => {
  const bankName = account.bankName?.trim() ?? "";
  const accountName = account.accountName?.trim() ?? "";
  const instructions = account.instructions?.trim() ?? "";
  const digits = account.accountNumber ?? "";
  const number = preview
    ? maskAccountNumber(digits)
    : groupAccountNumber(digits);

  return (
    <div
      className={clsx(
        "relative isolate flex h-full min-w-0 flex-col overflow-hidden rounded-2xl bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 text-white shadow-[0_20px_40px_-24px_rgba(6,36,30,0.8)] ring-1 ring-inset ring-white/10",
        preview
          ? "gap-4 p-4 sm:p-5"
          : "gap-5 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_44px_-22px_rgba(6,36,30,0.85)] sm:p-6"
      )}
    >
      {/* Texture and glows, clipped by the card so they can't widen it. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.07] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:16px_16px]"
      />
      <div
        aria-hidden
        className="animate-drift pointer-events-none absolute -right-20 -top-24 -z-10 h-60 w-60 rounded-full bg-brand-400/30 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-28 -left-16 -z-10 h-56 w-56 rounded-full bg-gold-400/20 blur-3xl"
      />

      <div className="flex min-w-0 items-center gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-inset ring-white/20">
          <Bank size={20} color="#fff" />
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="text-xs font-medium text-brand-200">{eyebrow}</span>
          <span
            className={clsx(
              "truncate text-base font-semibold",
              !bankName && "text-white/45"
            )}
            title={bankName || undefined}
          >
            {bankName || "Bank name"}
          </span>
        </div>
      </div>

      {/* The preview sits in a form, so it keeps number and name on one
          row where it can. */}
      <dl
        className={clsx(
          "flex gap-3",
          preview ? "flex-wrap items-end gap-x-8" : "flex-col"
        )}
      >
        <div className="flex min-w-0 flex-col gap-0.5">
          <dt className="text-xs font-medium text-brand-200">Account number</dt>
          <dd
            className={clsx(
              "break-all font-mono font-medium tracking-[0.06em] tabular-nums",
              preview ? "text-xl" : "text-2xl sm:text-[1.75rem] sm:leading-9",
              !digits && "text-white/45"
            )}
          >
            {number || "—"}
          </dd>
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <dt className="text-xs font-medium text-brand-200">Account name</dt>
          <dd
            className={clsx(
              "break-words text-sm font-medium",
              preview && "sm:leading-7",
              !accountName && "text-white/45"
            )}
          >
            {accountName || "Account name"}
          </dd>
        </div>
      </dl>

      {instructions && (
        <p
          className={clsx(
            "flex items-start gap-2 rounded-xl bg-white/[0.06] px-3 text-brand-50 ring-1 ring-inset ring-white/10",
            preview ? "py-2 text-[13px]" : "py-2.5 text-sm"
          )}
        >
          <MessageText1
            size={16}
            color={brand[200]}
            className="mt-0.5 shrink-0"
          />
          <span className="min-w-0 break-words">{instructions}</span>
        </p>
      )}

      {footer && (
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-white/10 pt-4">
          {footer}
        </div>
      )}
    </div>
  );
};

/** Translucent pill button for the dark bank card. */
export const CardAction = ({
  icon,
  tone = "default",
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: ReactNode;
  tone?: "default" | "danger";
}) => (
  <button
    type="button"
    className={clsx(
      "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-white ring-1 ring-inset transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:cursor-not-allowed disabled:opacity-50",
      tone === "danger"
        ? "bg-white/5 ring-white/15 hover:bg-danger-500/30 hover:ring-danger-300/50"
        : "bg-white/10 ring-white/20 hover:bg-white/20",
      className
    )}
    {...rest}
  >
    {icon}
    {children}
  </button>
);

/* ─────────────────────── Compact account line ─────────────────────── */

/** Bank, grouped number and name on two lines: for lists and modals. */
export const AccountLine = ({
  account,
}: {
  account: PaymentDestination | null;
}) => {
  if (!account) {
    return (
      <div className="flex min-w-0 items-center gap-3">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-warning-50 ring-1 ring-inset ring-warning-200/70">
          <EmptyWallet size={18} color={semantic.warning[700]} />
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="text-sm font-medium text-gray-900">
            No account to pay into
          </span>
          <span className="text-[13px] text-gray-500">
            Clients see the amount and the reference only
          </span>
        </div>
      </div>
    );
  }
  const number = groupAccountNumber(account.accountNumber);
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 ring-1 ring-inset ring-brand-100">
        <Bank size={18} color={brand[700]} />
      </span>
      <div className="flex min-w-0 flex-col">
        <span
          className="truncate text-sm font-medium text-gray-900"
          title={account.bankName}
        >
          {account.bankName}
        </span>
        <span
          className="truncate text-[13px] text-gray-500"
          title={`${number} · ${account.accountName}`}
        >
          <span className="font-mono tabular-nums text-gray-700">{number}</span>
          {" · "}
          {account.accountName}
        </span>
      </div>
    </div>
  );
};

/** Whose account a warehouse's clients pay into. */
export const AccountSourceBadge = ({
  warehouse,
}: {
  warehouse: WarehousePaymentAccount;
}) =>
  warehouse.destination ? (
    <StatusBadge tone="brand" label="Own account" />
  ) : warehouse.effective ? (
    <StatusBadge tone="neutral" label="Organisation's" />
  ) : (
    <StatusBadge tone="warning" label="No account" />
  );

/* ───────────────────────── Organisation tiles ───────────────────────── */

/** The organisation has no account: say what clients see, offer to add one. */
export const NoAccountCard = ({
  everyWarehouseHasOwn,
  onAdd,
}: {
  everyWarehouseHasOwn: boolean;
  onAdd: () => void;
}) => (
  <div className="relative isolate flex h-full min-w-0 flex-col items-start gap-4 overflow-hidden rounded-2xl border border-dashed border-brand-300/80 bg-gradient-to-br from-brand-50/70 via-white to-white p-5 sm:p-6">
    <span
      aria-hidden
      className="pointer-events-none absolute -right-16 -top-16 -z-10 h-52 w-52 rounded-full bg-[radial-gradient(circle,var(--color-brand-100)_0%,transparent_68%)]"
    />
    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-xs ring-1 ring-inset ring-brand-200">
      <Bank size={20} color={brand[700]} />
    </span>
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-brand-700">
        Organisation account
      </span>
      <h3 className="text-base font-semibold tracking-tight text-gray-900">
        No payment account yet
      </h3>
      <p className="max-w-md text-sm text-gray-500">
        {everyWarehouseHasOwn
          ? "Every warehouse has its own account, so clients aren't affected. Add one for warehouses without their own."
          : "Clients see only the amount and the reference, with no account to pay into. Add the account they should pay withdrawal fees into."}
      </p>
    </div>
    <Button
      variant="primary"
      size="sm"
      onClick={onAdd}
      leftSection={<Add size={16} color="currentColor" />}
      className="mt-auto"
    >
      Add account
    </Button>
  </div>
);

/** The handling fee, with a gold tile, a count-up figure and what a
 *  withdrawal is charged. */
export const HandlingFeeCard = ({
  amount,
  currency,
  onEdit,
}: {
  amount: string;
  currency: string;
  onEdit: () => void;
}) => {
  const isDefault = Number(amount) === PAYMENT_LIMITS.defaultHandlingFee;
  const formatted = formatPaymentAmount(amount, currency);
  return (
    <div className="group relative isolate flex h-full min-w-0 flex-col gap-4 overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-5 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-200 hover:shadow-md sm:p-6">
      <span
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-20 -z-10 h-56 w-56 rounded-full bg-[radial-gradient(circle,var(--color-gold-100)_0%,transparent_68%)] transition-transform duration-700 group-hover:scale-125"
      />
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 shadow-[0_6px_16px_-6px_rgba(196,143,44,0.55)]">
          <ReceiptText size={20} color="#fff" />
        </span>
        <Button
          variant="default"
          size="xs"
          onClick={onEdit}
          leftSection={<Edit2 size={14} color="currentColor" />}
          aria-label="Edit handling fee"
        >
          Edit
        </Button>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-gray-600">
          Handling fee
          {isDefault && <StatusBadge tone="neutral" label="Default" />}
        </span>
        <span className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-[1.875rem] font-semibold leading-none tracking-tight text-gray-900 tabular-nums">
            <CountUp value={formatted} />
          </span>
          <span className="text-sm font-medium text-gray-500">
            per withdrawal
          </span>
        </span>
      </div>
      <div className="mt-auto flex flex-col gap-2.5">
        <dl className="flex flex-col divide-y divide-dashed divide-gray-200 rounded-xl bg-gray-50/80 px-3.5 text-[13px] ring-1 ring-inset ring-gray-100">
          <div className="flex items-center justify-between gap-3 py-2">
            <dt className="whitespace-nowrap text-gray-500">Storage fee</dt>
            <dd className="text-right text-gray-700">From your fee policies</dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2">
            <dt className="whitespace-nowrap text-gray-500">Handling fee</dt>
            <dd className="whitespace-nowrap font-medium tabular-nums text-gray-900">
              + {formatted}
            </dd>
          </div>
        </dl>
        <p className="text-[13px] text-gray-500">
          Withdrawals already requested keep their fee.
        </p>
      </div>
    </div>
  );
};

/** Loading placeholder shaped like the two tiles. */
export const TileSkeleton = () => (
  <div className="flex h-full min-h-[15rem] flex-col gap-4 rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6">
    <div className="flex items-center gap-3">
      <Skeleton height={40} width={40} radius="md" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton height={10} width="35%" radius="sm" />
        <Skeleton height={14} width="50%" radius="sm" />
      </div>
    </div>
    <div className="flex flex-col gap-2">
      <Skeleton height={10} width="28%" radius="sm" />
      <Skeleton height={24} width="62%" radius="sm" />
    </div>
    <div className="mt-auto flex flex-col gap-2">
      <Skeleton height={10} width="24%" radius="sm" />
      <Skeleton height={14} width="44%" radius="sm" />
    </div>
  </div>
);

/** Changes are audited; account changes also notify the admins. */
export const AuditNote = ({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) => (
  <p
    className={clsx(
      "flex items-start gap-2 text-[13px] leading-5 text-gray-500",
      className
    )}
  >
    <ShieldTick size={16} color={brand[600]} className="mt-0.5 shrink-0" />
    <span>
      {children ??
        "Every change is recorded. Your organisation's admins are notified when an account changes."}
    </span>
  </p>
);
