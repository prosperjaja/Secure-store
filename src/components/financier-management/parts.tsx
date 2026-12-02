"use client";

import { ReactNode } from "react";
import { CloseButton, CopyButton } from "@mantine/core";
import { Copy, TickCircle } from "iconsax-reactjs";

import type { SentLink } from "@/src/api/types/auth";
import { AdminWarehouseLink } from "@/src/api/types/collateral";
import { PasswordLinkNotice } from "../shared/collateral-ui";
import { Button } from "../ui/mantine/button";
import { StatusBadge } from "../ui/status-badge";
import { brand, gray } from "../ui/tokens";

/**
 * Warehouse-link status. The BE folds rejections into OFFBOARDED with a
 * decisionReason, so those read as "Rejected" rather than "Offboarded".
 */
export const LinkStatusBadge = ({
  link,
}: {
  link: Pick<AdminWarehouseLink, "status" | "decisionReason">;
}) => {
  if (link.status === "OFFBOARDED" && link.decisionReason)
    return <StatusBadge tone="danger" label="Rejected" />;
  if (link.status === "PENDING")
    return <StatusBadge tone="warning" label="Awaiting review" />;
  return <StatusBadge status={link.status} />;
};

/** Drawer body: plain header, scrolling content, sticky footer. */
export const FormDrawer = ({
  title,
  description,
  onClose,
  closeDisabled,
  children,
  footer,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  closeDisabled?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}) => (
  <div className="flex h-full flex-col bg-white">
    <div className="flex shrink-0 items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 className="text-base font-semibold tracking-tight text-gray-900">
          {title}
        </h2>
        {description && (
          <p className="max-w-md text-sm text-gray-500">{description}</p>
        )}
      </div>
      <CloseButton
        onClick={onClose}
        disabled={closeDisabled}
        aria-label="Close"
      />
    </div>

    <div className="flex-1 overflow-y-auto">
      <div className="flex flex-col gap-6 px-5 py-5">{children}</div>
    </div>

    {footer && (
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-100 px-5 py-3">
        {footer}
      </div>
    )}
  </div>
);

/** Titled group of fields inside a drawer form. */
export const FormSection = ({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-4">
    <div className="flex flex-col gap-0.5">
      <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      {description && <p className="text-sm text-gray-500">{description}</p>}
    </div>
    {children}
  </section>
);

const CredentialRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-center justify-between gap-3 px-4 py-3">
    <span className="shrink-0 text-xs font-medium text-gray-500">{label}</span>
    <span className="min-w-0 truncate font-mono text-sm text-gray-900">
      {value}
    </span>
    <CopyButton value={value}>
      {({ copied, copy }) => (
        <Button
          variant="subtle"
          size="xs"
          onClick={copy}
          aria-label={`Copy ${label.toLowerCase()}`}
          className="shrink-0"
        >
          {copied ? (
            <TickCircle size={14} color={brand[600]} />
          ) : (
            <Copy size={14} color={gray[500]} />
          )}
        </Button>
      )}
    </CopyButton>
  </div>
);

/** A new user's sign-in details: their login email, and where the link to
 *  set their password went (SEC-09). Nothing here is secret. */
export const CredentialsPanel = ({
  email,
  link,
  onResend,
  resending,
}: {
  email: string;
  /** Null when the email couldn't be sent. */
  link: SentLink | null;
  onResend?: () => void;
  resending?: boolean;
}) => (
  <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
    <div className="flex flex-col gap-0.5">
      <p className="text-sm font-semibold text-gray-900">Sign-in details</p>
      <p className="text-sm text-gray-500">
        They sign in with this email once they&apos;ve set their password.
      </p>
    </div>
    <div className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
      <CredentialRow label="Login email" value={email} />
    </div>
    <PasswordLinkNotice link={link} onResend={onResend} resending={resending} />
  </div>
);
