"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { User, UserRole, AuthState } from "../types/auth";
import {
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
  clearAuthSession,
  setAuthSession,
} from "../lib/axios-config";
import { ApiUser, ApiUserRole } from "../api/types/auth";

interface AuthContextType extends AuthState {
  setSession: (args: {
    user: ApiUser | User;
    token: string;
    refreshToken?: string;
  }) => void;
  logout: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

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
      : best
  );
};

export const normalizeUser = (u: ApiUser | User): User => {
  if (!isApiUser(u)) {
    // Already an app User — but be defensive: an old localStorage entry might
    // have stored an uppercase API role, or no `roles` array at all.
    const rawRole = (u as unknown as { role?: string }).role;
    const mapped = isKnownAppRole(rawRole)
      ? (rawRole as UserRole)
      : toAppRole(rawRole) ?? UserRole.CLIENT;
    const roles =
      Array.isArray(u.roles) && u.roles.length
        ? (u.roles
            .map((r) => (isKnownAppRole(r) ? r : toAppRole(r)))
            .filter((r): r is UserRole => r !== null))
        : [mapped];
    return {
      ...u,
      role: mapped,
      roles: roles.length ? roles : [mapped],
    };
  }

  const apiRoles = Array.isArray(u.roles) && u.roles.length
    ? u.roles
    : u.role
    ? [u.role]
    : [];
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
    transactionPinUpdatedAt: u.transactionPinUpdatedAt ?? null,
    // Self-uploaded profile photo. Persisted via /users/me; the avatar in
    // the settings hero + anywhere that needs the user's photo reads off
    // this. `null` is the explicit "no photo" state from the BE.
    profilePhotoUrl: u.profilePhotoUrl ?? null,
  };
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
  });

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem(USER_STORAGE_KEY);
      const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);

      if (storedUser && storedToken) {
        const parsed = JSON.parse(storedUser) as User;
        const user = normalizeUser(parsed);
        setAuthState({ user, isAuthenticated: true, isLoading: false });
      } else {
        setAuthState({ user: null, isAuthenticated: false, isLoading: false });
      }
    } catch {
      setAuthState({ user: null, isAuthenticated: false, isLoading: false });
    }
  }, []);

  const setSession: AuthContextType["setSession"] = ({
    user,
    token,
    refreshToken,
  }) => {
    const normalized = normalizeUser(user);
    setAuthSession({ token, refreshToken, user: normalized });
    setAuthState({ user: normalized, isAuthenticated: true, isLoading: false });
  };

  const logout = () => {
    clearAuthSession();
    setAuthState({ user: null, isAuthenticated: false, isLoading: false });
  };

  const updateUser = (user: User) => {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    setAuthState({ user, isAuthenticated: true, isLoading: false });
  };

  return (
    <AuthContext.Provider
      value={{ ...authState, setSession, logout, updateUser }}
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
