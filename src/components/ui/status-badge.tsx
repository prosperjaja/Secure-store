import clsx from "clsx";

export type BadgeTone =
  | "neutral"
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "financed";

const TONE_CLASS: Record<BadgeTone, { pill: string; dot: string }> = {
  neutral: { pill: "bg-gray-100 text-gray-700", dot: "bg-gray-400" },
  brand: { pill: "bg-brand-50 text-brand-700", dot: "bg-brand-500" },
  success: { pill: "bg-success-50 text-success-700", dot: "bg-success-500" },
  warning: { pill: "bg-warning-50 text-warning-700", dot: "bg-warning-500" },
  danger: { pill: "bg-danger-50 text-danger-700", dot: "bg-danger-500" },
  info: { pill: "bg-info-50 text-info-700", dot: "bg-info-500" },
  // Encumbered by a financier (pledge/lien) — its own hue so it never reads
  // as plain "active".
  financed: { pill: "bg-financed-50 text-financed-700", dot: "bg-financed-500" },
};

/**
 * Every status the backend emits (Prisma enums: receipt, approval,
 * withdrawal, loan, trade, pledge, lien, release request, warehouse link,
 * financier org, tenant, warehouse, user) plus the FE receipt groups.
 * Tone encodes *what the user should feel*: success = settled/usable,
 * warning = waiting on someone, financed = pledged/liened to a financier,
 * danger = failed/blocked, neutral = finished/inert.
 */
const STATUS: Record<string, { tone: BadgeTone; label?: string }> = {
  // usable / settled
  ACTIVE: { tone: "success" },
  APPROVED: { tone: "success" },
  ACCEPTED: { tone: "success" },
  COMPLETED: { tone: "success" },
  SETTLED: { tone: "success" },
  REPAID: { tone: "success" },
  RELEASED: { tone: "success" },
  // waiting on someone
  PENDING: { tone: "warning" },
  PENDING_APPROVAL: { tone: "warning", label: "Pending approval" },
  PENDING_PAYMENT: { tone: "warning", label: "Awaiting payment" },
  PAID_PENDING_APPROVAL: { tone: "warning", label: "Paid · awaiting approval" },
  PENDING_SETTLEMENT: { tone: "warning", label: "Pending settlement" },
  HELD_PLEDGE_PENDING: { tone: "warning", label: "Pledge pending" },
  LISTED: { tone: "info", label: "Listed" },
  // pledged / liened to a financier
  HELD_LIEN: { tone: "financed", label: "Under lien" },
  LIEN: { tone: "financed", label: "Under lien" },
  LIENED: { tone: "financed", label: "Encumbered" },
  PLEDGED: { tone: "financed" },
  PLEDGE: { tone: "financed", label: "Pledged" },
  PARTIALLY_RELEASED: { tone: "financed", label: "Partially released" },
  HELD_WITHDRAWAL: { tone: "info", label: "Held for withdrawal" },
  HELD_TRADE: { tone: "info", label: "Held for trade" },
  HELD_LOAN: { tone: "info", label: "Held for loan" },
  // failed / blocked
  REJECTED: { tone: "danger" },
  DEFAULTED: { tone: "danger" },
  SEIZED: { tone: "danger" },
  SUSPENDED: { tone: "danger" },
  FORCE_RELEASED: { tone: "danger", label: "Force released" },
  // finished / inert
  WITHDRAWN: { tone: "neutral" },
  PARTIALLY_WITHDRAWN: { tone: "neutral", label: "Partially withdrawn" },
  TRADED: { tone: "neutral" },
  TRADED_OUT: { tone: "neutral", label: "Traded out" },
  SPLIT: { tone: "neutral" },
  CANCELLED: { tone: "neutral" },
  EXPIRED: { tone: "neutral" },
  OFFBOARDED: { tone: "neutral" },
  INACTIVE: { tone: "neutral" },
  DEACTIVATED: { tone: "neutral" },
  MAINTENANCE: { tone: "warning" },
  DRAFT: { tone: "neutral" },
};

const humanize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());

const normalize = (s: string) => s.trim().toUpperCase().replace(/[\s-]+/g, "_");

/** Tone + label for a raw backend status (any casing). */
export const resolveStatus = (status?: string | null) => {
  if (!status) return { tone: "neutral" as BadgeTone, label: "—" };
  const key = normalize(status);
  const hit = STATUS[key];
  return { tone: hit?.tone ?? "neutral", label: hit?.label ?? humanize(key) };
};

/** Dot + label pill for a backend status. Pass `tone`/`label` to override. */
export const StatusBadge = ({
  status,
  tone,
  label,
  className,
}: {
  status?: string | null;
  tone?: BadgeTone;
  label?: string;
  className?: string;
}) => {
  const resolved = resolveStatus(status);
  const t = TONE_CLASS[tone ?? resolved.tone];
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium",
        t.pill,
        className
      )}
    >
      <span aria-hidden className={clsx("h-1.5 w-1.5 rounded-full", t.dot)} />
      {label ?? resolved.label}
    </span>
  );
};
