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

  return {
    id: u.id,
    email: u.email,
    firstName: u.firstName ?? "",
    lastName: u.lastName ?? "",
    role: resolvedRoles[0],
    roles: resolvedRoles,
    tenantId: u.tenantId,
    warehouseId: u.warehouseId,
    avatarUrl: u.avatarUrl,
    phoneNumber: u.phone,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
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
