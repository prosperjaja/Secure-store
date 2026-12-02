import axios, {
  AxiosError,
  AxiosInstance,
  InternalAxiosRequestConfig,
} from "axios";

import { signInUrl } from "./session";
import { rememberErrorReference } from "./error-reference";
import { SITE_PATHS } from "../config/site-pages";

export const TOKEN_STORAGE_KEY = "token";
/** Legacy key — the backend never issued refresh tokens. Still cleared on
 *  logout so old sessions don't leave it behind. */
const LEGACY_REFRESH_TOKEN_STORAGE_KEY = "refreshToken";
export const USER_STORAGE_KEY = "user";
/** When the session last saw real input (epoch ms). Shared by every tab, so
 *  activity in any of them keeps them all signed in (R-26). Sign-out leaves
 *  it, so other tabs can tell an idle sign-out from one by hand; the next
 *  sign-in resets it. */
export const LAST_ACTIVITY_STORAGE_KEY = "lastActivity";
/** sessionStorage: the role this tab acts as (`X-Active-Role`). Per tab, so
 *  switching role in one leaves the others as they were (R-25); kept with
 *  the user's id, so it never carries over to someone else signing in. */
const ACTIVE_ROLE_STORAGE_KEY = "activeRole";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

if (!BASE_URL && typeof window !== "undefined") {
  console.warn(
    "[secure-store] NEXT_PUBLIC_API_BASE_URL is not set. API requests will fail.",
  );
}

const normalizedBase = (BASE_URL ?? "").replace(/\/+$/, "");

/** Origin of the SecureStore API, e.g. `https://api.example.com`. */
const apiOrigin = (() => {
  try {
    return new URL(normalizedBase).origin;
  } catch {
    return null;
  }
})();

/** True when `url` (absolute or relative to the API base) targets our API. */
export const isApiUrl = (url: string): boolean => {
  if (!/^[a-z][a-z0-9+.-]*:/i.test(url) && !url.startsWith("//")) return true;
  try {
    return apiOrigin !== null && new URL(url).origin === apiOrigin;
  } catch {
    return false;
  }
};

/** Path prefix of our storage endpoint, under any base path the API has. */
const apiFilesPath = (() => {
  try {
    return `${new URL(normalizedBase).pathname.replace(/\/+$/, "")}/store/v1/files/`;
  } catch {
    return "/store/v1/files/";
  }
})();

/**
 * The absolute URL of a file served by our own storage endpoint
 * (`<api origin>/store/v1/files/…`), or null for anything else. Stored
 * document and photo links are user-influenced, so the bearer token is
 * attached to nothing else (FE-1).
 */
export const apiFileUrl = (url?: string | null): string | null => {
  if (!url || apiOrigin === null) return null;
  try {
    const u = new URL(url, `${normalizedBase}/`);
    return u.origin === apiOrigin && u.pathname.startsWith(apiFilesPath)
      ? u.href
      : null;
  } catch {
    return null;
  }
};

export const isApiFileUrl = (url?: string | null): boolean =>
  apiFileUrl(url) !== null;

/**
 * Pages anyone can open signed out. A token the backend refuses (e.g. every
 * token after a secret rotation) must not bounce these to sign-in: the
 * emailed reset link and the warehouse desk have to load on the first try.
 */
const PUBLIC_PATHS = [
  ...SITE_PATHS,
  "/sign-in",
  "/forgot-password",
  "/reset-password",
  "/warehouse-sign-in",
];
export const isPublicPath = (pathname: string) => PUBLIC_PATHS.includes(pathname);

/** Fired on `window` whenever the interceptor drops a refused session, so
 *  the auth context resets instead of guards acting on a dead token. */
export const SESSION_CLEARED_EVENT = "securestore:session-cleared";

/** Fired when a bank route answers FINANCIER_ORG_SUSPENDED: the bank was
 *  suspended, so the app re-reads its status and shows the suspended banner
 *  (see OrgSuspendedProvider). */
export const ORG_SUSPENDED_EVENT = "securestore:org-suspended";

const getAccessToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
};

/** True while `token` is still the session this browser holds: another tab
 *  may have signed out, or in as someone else, since this one read it. */
export const isStoredToken = (token: string | null) =>
  getAccessToken() === token;

/** The bearer token a request went out with, or null when it had none. */
const sentToken = (config?: InternalAxiosRequestConfig): string | null => {
  const header = config?.headers?.get("Authorization");
  return typeof header === "string" && header.startsWith("Bearer ")
    ? header.slice("Bearer ".length)
    : null;
};

/** When the session last saw real input, or null if that isn't recorded. */
export const readLastActivity = (): number | null => {
  if (typeof window === "undefined") return null;
  const at = Number(window.localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY));
  return Number.isFinite(at) && at > 0 ? at : null;
};

export const writeLastActivity = (at = Date.now()) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(at));
};

/** The role this tab acts as for `userId`, or null if it hasn't one yet. */
export const getTabRole = (userId: string): string | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(ACTIVE_ROLE_STORAGE_KEY);
    const saved = raw
      ? (JSON.parse(raw) as { userId?: unknown; role?: unknown })
      : null;
    return saved?.userId === userId && typeof saved.role === "string"
      ? saved.role
      : null;
  } catch {
    return null;
  }
};

export const setTabRole = (userId: string, role: string) => {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      ACTIVE_ROLE_STORAGE_KEY,
      JSON.stringify({ userId, role }),
    );
  } catch {
    // Storage refused: the tab acts as the stored user's role instead.
  }
};

/**
 * Resolve the `X-Active-Role` header value for the current request.
 *
 * The backend honors `X-Active-Role` as a *down-scope* hint: a privileged
 * user (admin/manager) can explicitly act as a lower-privilege persona for
 * a single request, and the backend's `forClientScope` / `RolesGuard` /
 * warehouse-scoping all read from this header instead of the raw JWT roles.
 *
 * We only send it when the user actually has more than one role — single-
 * role users have nothing to down-scope to, and the header would just be
 * noise on the wire (the backend would ignore it for unknown roles anyway).
 *
 * The role is this tab's own (sessionStorage), so a switch in another tab
 * doesn't change what this one sends; a tab that hasn't chosen one acts as
 * the stored user's role.
 *
 * Header value matches the backend role enum: UPPER_SNAKE_CASE.
 */
const getActiveRoleHeader = (): string | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      id?: string;
      role?: string;
      roles?: string[];
    };
    const roles = Array.isArray(parsed.roles) ? parsed.roles : [];
    if (roles.length <= 1) return null;
    const role = (parsed.id && getTabRole(parsed.id)) || parsed.role;
    if (!role) return null;
    return role.toUpperCase();
  } catch {
    return null;
  }
};

const clearSession = () => {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(LEGACY_REFRESH_TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
  window.sessionStorage.removeItem(ACTIVE_ROLE_STORAGE_KEY);
};

// Set once a refused session is on its way to sign-in (a full page load), so
// the route guard doesn't race it with a redirect of its own, and the first
// reason (expired, offboarded) is the one sign-in shows.
let leavingForSignIn = false;
export const isLeavingForSignIn = () => leavingForSignIn;

/** Drop the session and load sign-in fresh at `url`. */
export const leaveForSignIn = (url: string) => {
  if (typeof window === "undefined") return;
  const first = !leavingForSignIn;
  leavingForSignIn = true;
  clearSession();
  window.dispatchEvent(new Event(SESSION_CLEARED_EVENT));
  if (first) window.location.assign(url);
};

if (typeof window !== "undefined") {
  // Back from sign-in to a page the browser kept as it was left: that page
  // is still waiting on the navigation, so start it fresh instead.
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && leavingForSignIn) window.location.reload();
  });
}

const createApiInstance = (): AxiosInstance => {
  const instance = axios.create({
    baseURL: `${normalizedBase}/store/v1`,
    timeout: 30_000,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
  });

  instance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    // Credentials and the persona header go to our API only — never to an
    // absolute URL on another host (stored links are user-influenced).
    if (!isApiUrl(config.url ?? "")) return config;
    const token = getAccessToken();
    // A request that names its own credentials keeps them: sign-out ends
    // the session it was given, even once the stored one is gone.
    if (token && config.headers && !config.headers.has("Authorization")) {
      config.headers.set("Authorization", `Bearer ${token}`);
    }
    const activeRole = getActiveRoleHeader();
    if (activeRole && config.headers) {
      config.headers.set("X-Active-Role", activeRole);
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      const status = error.response?.status;
      const url = error.config?.url ?? "";
      const body = error.response?.data as
        | { code?: unknown; requestId?: unknown }
        | undefined;
      const code = body?.code;
      // An error page can quote it if the screen breaks next.
      rememberErrorReference(
        body?.requestId ?? error.response?.headers?.["x-request-id"],
      );
      // A refusal speaks only for the session it was sent with. If another
      // tab has signed in or out since, that session isn't this tab's to
      // drop: the auth context's storage listener moves this tab on (R-25).
      const sameSession = isStoredToken(sentToken(error.config));

      if (typeof window !== "undefined" && status === 403) {
        // The bank was offboarded: a token from before still works for up to
        // 24h, but every bank route refuses it. Treat it like an expired
        // session, and let sign-in explain why (SEC-08).
        // Sign-in's own refusal is shown by the sign-in page itself.
        if (
          code === "ORG_OFFBOARDED" &&
          !url.includes("/auth/") &&
          sameSession
        ) {
          leaveForSignIn(signInUrl({ reason: "offboarded" }));
          return Promise.reject(error);
        }
        // The account was disabled or its organisation suspended: the
        // backend ended the session, and sign-in says why (batch 3B).
        if (
          (code === "USER_INACTIVE" || code === "TENANT_SUSPENDED") &&
          !url.includes("/auth/") &&
          sameSession
        ) {
          leaveForSignIn(
            signInUrl({
              reason: code === "USER_INACTIVE" ? "inactive" : "suspended",
            }),
          );
          return Promise.reject(error);
        }
        if (code === "FINANCIER_ORG_SUSPENDED") {
          window.dispatchEvent(new Event(ORG_SUSPENDED_EVENT));
        }
      }

      // Auto-clear session on 401 — except on the sign-in calls themselves,
      // where we want the UI to surface "invalid credentials" without also
      // wiping any in-progress state.
      const isAuthCall = url.includes("/auth/");
      if (
        status === 401 &&
        !isAuthCall &&
        sameSession &&
        typeof window !== "undefined"
      ) {
        const { pathname, search } = window.location;
        // Public pages stay put (the session is simply gone); app pages go
        // to sign-in with a way back.
        if (isPublicPath(pathname)) {
          clearSession();
          window.dispatchEvent(new Event(SESSION_CLEARED_EVENT));
        } else {
          leaveForSignIn(
            signInUrl({ expired: true, next: `${pathname}${search}` }),
          );
        }
      }

      return Promise.reject(error);
    },
  );

  return instance;
};

export const api = createApiInstance();

export const setAuthSession = (args: { token: string; user?: unknown }) => {
  if (typeof window === "undefined") return;
  // A new session starts out active. Written before the token, so a tab
  // that reloads on the token change never reads an earlier session's time.
  writeLastActivity();
  window.localStorage.setItem(TOKEN_STORAGE_KEY, args.token);
  if (args.user !== undefined) {
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(args.user));
  }
};

export const clearAuthSession = clearSession;
