"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { User, UserRole, AuthState } from "../types/auth";
import {
  SESSION_CLEARED_EVENT,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
  clearAuthSession,
  getTabRole,
  isPublicPath,
  isStoredToken,
  leaveForSignIn,
  readLastActivity,
  setAuthSession,
  setTabRole,
} from "../lib/axios-config";
import {
  getTokenExpiryMs,
  idleTimeoutMinutes,
  isIdleTimedOut,
  isTokenExpired,
  signInUrl,
} from "../lib/session";
import { authRoutes } from "../api";
import { ApiUser, ApiUserRole } from "../api/types/auth";

interface AuthContextType extends AuthState {
  setSession: (args: { user: ApiUser | User; token: string }) => void;
  logout: () => void;
  updateUser: (user: User) => void;
  /** True when a stored session was found already expired on load, so the
   *  sign-in screen can say why the user is there. */
  sessionExpired: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** The longest a browser timer can wait: 2^31 - 1 ms, about 24.8 days. A
 *  longer delay overflows and the timer fires at once. */
const MAX_TIMER_MS = 2 ** 31 - 1;

const API_ROLE_TO_APP_ROLE: Record<ApiUserRole, UserRole> = {
  GLOBAL_ADMIN: UserRole.GLOBAL_ADMIN,
  TENANT_ADMIN: UserRole.TENANT_ADMIN,
  WAREHOUSE_MANAGER: UserRole.WAREHOUSE_MANAGER,
  FINANCIER: UserRole.FINANCIER,
  CLIENT: UserRole.CLIENT,
};

const isApiUser = (u: ApiUser | User): u is ApiUser => {
  const role = (u as ApiUser).role;
  const roles = (u as ApiUser).roles;
  if (Array.isArray(roles) && roles.length) {
    return typeof roles[0] === "string" && roles[0] === roles[0].toUpperCase();
  }
  return (
    typeof role === "string" && role.length > 0 && role === role.toUpperCase()
  );
};

const toAppRole = (raw?: ApiUserRole | string): UserRole | null => {
  if (!raw) return null;
  return API_ROLE_TO_APP_ROLE[raw as ApiUserRole] ?? null;
};

const isKnownAppRole = (value: unknown): value is UserRole =>
  typeof value === "string" &&
  (Object.values(UserRole) as string[]).includes(value);

/**
 * Privilege ordering used to pick a sensible default persona at login.
 * Highest privilege first; falls back to CLIENT for unknown roles so we
 * never crash. The persona switcher lets the user down-scope from here.
 */
const ROLE_PRIVILEGE: Record<UserRole, number> = {
  [UserRole.GLOBAL_ADMIN]: 5,
  [UserRole.TENANT_ADMIN]: 4,
  [UserRole.WAREHOUSE_MANAGER]: 3,
  [UserRole.FINANCIER]: 2,
  [UserRole.CLIENT]: 1,
};

const pickHighestRole = (roles: UserRole[]): UserRole => {
  if (roles.length === 0) return UserRole.CLIENT;
  return roles.reduce((best, current) =>
    (ROLE_PRIVILEGE[current] ?? 0) > (ROLE_PRIVILEGE[best] ?? 0)
      ? current
      : best,
  );
};

export const normalizeUser = (u: ApiUser | User): User => {
  if (!isApiUser(u)) {
    // Already an app User — but be defensive: an old localStorage entry might
    // have stored an uppercase API role, or no `roles` array at all.
    const rawRole = (u as unknown as { role?: string }).role;
    const mapped = isKnownAppRole(rawRole)
      ? (rawRole as UserRole)
      : (toAppRole(rawRole) ?? UserRole.CLIENT);
    const roles =
      Array.isArray(u.roles) && u.roles.length
        ? u.roles
            .map((r) => (isKnownAppRole(r) ? r : toAppRole(r)))
            .filter((r): r is UserRole => r !== null)
        : [mapped];
    return {
      ...u,
      role: mapped,
      roles: roles.length ? roles : [mapped],
    };
  }

  const apiRoles =
    Array.isArray(u.roles) && u.roles.length ? u.roles : u.role ? [u.role] : [];
  const appRoles = apiRoles
    .map(toAppRole)
    .filter((r): r is UserRole => r !== null);
  const resolvedRoles = appRoles.length ? appRoles : [UserRole.CLIENT];

  // Default to the most-privileged role the user actually has. The persona
  // switcher lets them down-scope (e.g. an admin acting as a client) after
  // login. Defaulting to a role they don't have would crash UI that gates on
  // `roles.includes(...)` and would also produce a mismatch with the backend
  // (the X-Active-Role header is ignored when the role isn't in the JWT).
  const defaultRole = pickHighestRole(resolvedRoles);

  return {
    id: u.id,
    email: u.email,
    firstName: u.firstName ?? "",
    lastName: u.lastName ?? "",
    middleName: u.middleName ?? null,
    role: defaultRole,
    roles: resolvedRoles,
    tenantId: u.tenantId,
    warehouseId: u.warehouseId,
    warehouse: u.warehouse ?? null,
    avatarUrl: u.avatarUrl,
    // Prefer the canonical `phoneNumber` from the unified projection; fall
    // back to the legacy `phone` alias from older payloads.
    phoneNumber: u.phoneNumber ?? u.phone ?? null,
    contactEmail: u.contactEmail ?? null,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
    // Security posture — surfaced on /auth/me. Drives the txn auth gate
    // and the PIN/2FA sections of the settings page.
    twoFactorEnabled: u.twoFactorEnabled,
    twoFactorEnabledAt: u.twoFactorEnabledAt ?? null,
    transactionPinSet: u.transactionPinSet,
    idleTimeoutSeconds: u.idleTimeoutSeconds,
    transactionPinUpdatedAt: u.transactionPinUpdatedAt ?? null,
    // Self-uploaded profile photo. Persisted via /users/me; the avatar in
    // the settings hero + anywhere that needs the user's photo reads off
    // this. `null` is the explicit "no photo" state from the BE.
    profilePhotoUrl: u.profilePhotoUrl ?? null,
  };
};

/**
 * `user` as this tab acts: the persona the tab chose, while the user still
 * holds it, else the stored one, which becomes this tab's from here (R-25).
 */
const withTabRole = (user: User): User => {
  const chosen = getTabRole(user.id);
  const role =
    isKnownAppRole(chosen) && user.roles?.includes(chosen) ? chosen : user.role;
  setTabRole(user.id, role);
  return role === user.role ? user : { ...user, role };
};

/**
 * Tells the backend the session is over (`POST /auth/logout`). Best effort:
 * never awaited, so it can't hold up leaving, and a failure changes nothing
 * here. The endpoint is a stub for now; it revokes once AUTH-01 lands.
 */
export const endServerSession = (token: string | null) => {
  if (token) void authRoutes.logout(token).catch(() => {});
};

/** The keys that say whose session this browser holds. */
const SESSION_KEYS = [TOKEN_STORAGE_KEY, USER_STORAGE_KEY];

/**
 * Sign-in for a tab whose session another tab ended, saying why as far as
 * this tab can tell: its copy of the token ran out, or the idle time (which
 * every tab shares) did. Otherwise someone signed out by hand.
 */
const signInUrlAfterElsewhere = (token: string | null, idleMinutes: number) => {
  const { pathname, search } = window.location;
  const next = `${pathname}${search}`;
  if (token && isTokenExpired(token)) return signInUrl({ expired: true, next });
  if (isIdleTimedOut(readLastActivity(), idleMinutes)) {
    return signInUrl({ reason: "idle", idleMinutes, next });
  }
  return signInUrl();
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
  });
  const [token, setToken] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem(USER_STORAGE_KEY);
      const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);

      if (storedToken && isTokenExpired(storedToken)) {
        clearAuthSession();
        setSessionExpired(true);
        setAuthState({ user: null, isAuthenticated: false, isLoading: false });
        return;
      }

      if (storedUser && storedToken) {
        const parsed = JSON.parse(storedUser) as User;
        const user = withTabRole(normalizeUser(parsed));
        setToken(storedToken);
        setAuthState({ user, isAuthenticated: true, isLoading: false });
      } else {
        setAuthState({ user: null, isAuthenticated: false, isLoading: false });
      }
    } catch {
      setAuthState({ user: null, isAuthenticated: false, isLoading: false });
    }
  }, []);

  const setSession: AuthContextType["setSession"] = ({ user, token }) => {
    const normalized = normalizeUser(user);
    // A different account may have used this tab — never show its cache.
    // (Queries only: the sign-in mutation is still settling.)
    queryClient.removeQueries();
    setAuthSession({ token, user: normalized });
    setTabRole(normalized.id, normalized.role);
    setToken(token);
    setAuthState({ user: normalized, isAuthenticated: true, isLoading: false });
  };

  const logout = useCallback(() => {
    // Read before the clear; the call carries the token itself.
    endServerSession(localStorage.getItem(TOKEN_STORAGE_KEY));
    clearAuthSession();
    queryClient.clear();
    setToken(null);
    setAuthState({ user: null, isAuthenticated: false, isLoading: false });
  }, [queryClient]);

  // The API interceptor drops a session the backend refuses (401). Mirror
  // that here so guards and nav stop treating the dead token as signed in.
  useEffect(() => {
    const onCleared = () => {
      queryClient.clear();
      setToken(null);
      setAuthState({ user: null, isAuthenticated: false, isLoading: false });
    };
    window.addEventListener(SESSION_CLEARED_EVENT, onCleared);
    return () => window.removeEventListener(SESSION_CLEARED_EVENT, onCleared);
  }, [queryClient]);

  // Every tab shares the browser's one session (R-25). When another tab
  // signs out, this one follows; when another signs in, as anyone, this one
  // reloads into that session rather than act for it under the old name.
  const idleMinutes = idleTimeoutMinutes(authState.user);
  useEffect(() => {
    if (authState.isLoading) return;
    const follow = () => {
      const stored = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (stored === token) return;
      queryClient.clear();
      if (stored) {
        window.location.reload();
        return;
      }
      // Public pages stay put, as when the backend refuses a session.
      if (isPublicPath(window.location.pathname)) {
        window.dispatchEvent(new Event(SESSION_CLEARED_EVENT));
        return;
      }
      leaveForSignIn(signInUrlAfterElsewhere(token, idleMinutes));
    };
    const onStorage = (e: StorageEvent) => {
      if (e.storageArea !== localStorage) return;
      // A null key means storage was cleared outright.
      if (e.key === null || SESSION_KEYS.includes(e.key)) follow();
    };
    // A change can land before this listener does (e.g. while the tab loads).
    if (token) follow();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [authState.isLoading, token, idleMinutes, queryClient]);

  // The backend issues fixed-lifetime tokens with no refresh, so end the
  // session the moment the token lapses rather than on the next failed call.
  useEffect(() => {
    if (!token) return;
    const expiry = getTokenExpiryMs(token);
    if (expiry === null) return;
    let timer = 0;
    const schedule = () => {
      const left = expiry - Date.now();
      // An expiry further off than a timer can wait is reached in steps.
      if (left > MAX_TIMER_MS) {
        timer = window.setTimeout(schedule, MAX_TIMER_MS);
        return;
      }
      timer = window.setTimeout(
        () => {
          // Only while it's still the browser's session: if another tab has
          // signed in since, that session isn't this timer's to end (R-25).
          if (!isStoredToken(token)) return;
          const { pathname, search } = window.location;
          leaveForSignIn(
            signInUrl({ expired: true, next: `${pathname}${search}` }),
          );
        },
        Math.max(0, left),
      );
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [token]);

  const updateUser = (user: User) => {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    // The persona stays this tab's own; the stored role only seeds new tabs.
    setTabRole(user.id, user.role);
    setAuthState({ user, isAuthenticated: true, isLoading: false });
  };

  return (
    <AuthContext.Provider
      value={{ ...authState, setSession, logout, updateUser, sessionExpired }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
