import { User, UserRole } from "../types/auth";

/**
 * Reads the `exp` claim (seconds since epoch) out of a JWT without
 * verifying it — the backend is the authority; the FE only uses this to
 * end the session on time instead of waiting for the first 401.
 * Returns the expiry in epoch milliseconds, or null when unreadable.
 */
export const getTokenExpiryMs = (token: string): number | null => {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const exp = (JSON.parse(json) as { exp?: unknown }).exp;
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
};

export const isTokenExpired = (token: string, now = Date.now()) => {
  const expiry = getTokenExpiryMs(token);
  return expiry !== null && expiry <= now;
};

/**
 * How long a session may sit idle before it's signed out (D-18): 15 minutes
 * at a warehouse desk, at a bank and for admins, 30 for clients. Someone
 * with several roles gets the shortest, whichever role they're acting as,
 * since one token carries them all.
 */
export const IDLE_TIMEOUT_MINUTES: Record<UserRole, number> = {
  [UserRole.WAREHOUSE_MANAGER]: 15,
  [UserRole.TENANT_ADMIN]: 15,
  [UserRole.FINANCIER]: 15,
  [UserRole.GLOBAL_ADMIN]: 15,
  [UserRole.CLIENT]: 30,
};

/** The idle warning counts down for this long before signing out. */
export const IDLE_WARNING_MS = 60_000;

const SHORTEST_IDLE_MINUTES = Math.min(...Object.values(IDLE_TIMEOUT_MINUTES));

/** The idle limit, in minutes, for `user`: the session's own, from
 *  sign-in, or else the shortest their roles allow. */
export const idleTimeoutMinutes = (
  user: Pick<User, "role" | "roles" | "idleTimeoutSeconds"> | null
): number => {
  if (!user) return SHORTEST_IDLE_MINUTES;
  if (user.idleTimeoutSeconds && user.idleTimeoutSeconds > 0) {
    return Math.max(1, Math.round(user.idleTimeoutSeconds / 60));
  }
  const roles = user.roles?.length ? user.roles : [user.role];
  return Math.min(
    ...roles.map((r) => IDLE_TIMEOUT_MINUTES[r] ?? SHORTEST_IDLE_MINUTES)
  );
};

/** True once a session last active at `lastActivity` (epoch ms) has sat
 *  idle for `minutes`. */
export const isIdleTimedOut = (
  lastActivity: number | null,
  minutes: number,
  now = Date.now()
) => lastActivity !== null && now - lastActivity >= minutes * 60_000;

/** `?minutes=` from an idle sign-out, when it's one of the lengths above. */
export const idleMinutesFromParam = (raw: string | null): number | null => {
  const minutes = Number(raw);
  return Object.values(IDLE_TIMEOUT_MINUTES).includes(minutes) ? minutes : null;
};

/** Why the user landed on sign-in; the page explains it. */
/** Why sign-in was reached: an ended session, idleness, or an account an
 *  administrator closed (disabled, organisation suspended, bank
 *  offboarded). */
export type SignInReason =
  | "expired"
  | "offboarded"
  | "idle"
  | "inactive"
  | "suspended";

/** Sign-in URL that brings the user back to where they were. */
export const signInUrl = (
  opts: {
    next?: string;
    expired?: boolean;
    reason?: SignInReason;
    /** With `reason: "idle"`: the limit that applied, for the page to quote. */
    idleMinutes?: number;
  } = {}
) => {
  const params = new URLSearchParams();
  const reason = opts.reason ?? (opts.expired ? "expired" : undefined);
  if (reason) params.set("reason", reason);
  if (reason === "idle" && opts.idleMinutes) {
    params.set("minutes", String(opts.idleMinutes));
  }
  if (opts.next && opts.next !== "/" && !opts.next.startsWith("/sign-in")) {
    params.set("next", opts.next);
  }
  const qs = params.toString();
  return qs ? `/sign-in?${qs}` : "/sign-in";
};

const AUTH_PAGES = [
  "/sign-in",
  "/warehouse-sign-in",
  "/forgot-password",
  "/reset-password",
];

/**
 * A `?next=` target, only when it stays on this site. It's resolved the
 * way the browser will resolve it (URL parsing drops tabs and newlines, so
 * `/<tab>/host` becomes `//host`) and kept only when the origin is ours.
 * Comparing characters instead would miss those forms.
 */
export const safeNextPath = (
  next: string | null | undefined,
  origin: string
): string => {
  if (!next || !next.startsWith("/")) return "/dashboard";
  try {
    const url = new URL(next, origin);
    if (url.origin !== origin) return "/dashboard";
    if (AUTH_PAGES.some((p) => url.pathname.startsWith(p))) return "/dashboard";
    return url.pathname + url.search + url.hash;
  } catch {
    return "/dashboard";
  }
};

/** Where to land after signing in: the guarded page that bounced the user
 *  here (`?next=`), else the dashboard. */
export const postLoginPath = () => {
  if (typeof window === "undefined") return "/dashboard";
  const next = new URLSearchParams(window.location.search).get("next");
  return safeNextPath(next, window.location.origin);
};
