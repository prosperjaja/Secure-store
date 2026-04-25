/**
 * Authentication and Authorization Types
 * Simple role-based system for multi-tenant warehouse management
 */

/**
 * User roles in the system
 */
export enum UserRole {
  CLIENT = "client",
  WAREHOUSE_MANAGER = "warehouse_manager",
  TENANT_ADMIN = "tenant_admin",
  FINANCIER = "financier",
  GLOBAL_ADMIN = "global_admin",
}

/**
 * User interface representing an authenticated user
 */
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  /** The currently active role driving role-based rendering. */
  role: UserRole;
  /** Every role available to this user. Always at least one entry. */
  roles?: UserRole[];
  tenantId?: string; // For multi-tenant isolation
  warehouseId?: string; // For warehouse managers
  avatarUrl?: string;
  phoneNumber?: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Authentication state
 */
export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

/**
 * Login credentials
 */
export interface LoginCredentials {
  email: string;
  password: string;
}

/**
 * Registration data
 */
export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
}

/**
 * Authentication response from API
 */
export interface AuthResponse {
  user: User;
  token: string;
  refreshToken?: string;
}

/**
 * Helper function to get user's full name
 */
export function getUserFullName(user: User): string {
  const first = user.firstName?.trim();
  const last = user.lastName?.trim();
  const full = [first, last].filter(Boolean).join(" ");
  if (full) return full;
  if (user.email) return user.email.split("@")[0];
  return "User";
}

/**
 * Helper function to get role display name
 */
export function getRoleDisplayName(role: UserRole | string | undefined): string {
  const roleNames: Record<UserRole, string> = {
    [UserRole.CLIENT]: "Client/Depositor",
    [UserRole.WAREHOUSE_MANAGER]: "Warehouse Manager",
    [UserRole.TENANT_ADMIN]: "Tenant Administrator",
    [UserRole.FINANCIER]: "Financier",
    [UserRole.GLOBAL_ADMIN]: "Global Administrator",
  };
  if (!role) return "User";
  if ((roleNames as Record<string, string>)[role]) {
    return (roleNames as Record<string, string>)[role];
  }
  // Fallback: humanise an unknown role like "CLIENT" → "Client".
  return role
    .toString()
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)\w/g, (c) => c.toUpperCase());
}
