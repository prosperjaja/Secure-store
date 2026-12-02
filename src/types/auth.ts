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
  /** Optional middle name, surfaced on the unified projection. */
  middleName?: string | null;
  /** The currently active role driving role-based rendering. */
  role: UserRole;
  /** Every role available to this user. Always at least one entry. */
  roles?: UserRole[];
  tenantId?: string; // For multi-tenant isolation
  /** Set only for a warehouse-desk session. */
  warehouseId?: string;
  /** The warehouse a desk session is signed in at. */
  warehouse?: { id: string; name: string; code?: string | null } | null;
  avatarUrl?: string;
  phoneNumber?: string | null;
  /**
   * Real mailbox for OTPs and password resets. Read-only on this surface —
   * changing it is gated by a planned step-up flow (same shape as
   * CHANGE_PASSWORD).
   */
  contactEmail?: string | null;
  createdAt?: string;
  updatedAt?: string;

  /** Per-transaction OTP gating opted in by the user. Drives the
   *  `<TransactionAuthGate>` in withdraw / loan / trade flows. */
  twoFactorEnabled?: boolean;
  twoFactorEnabledAt?: string | null;
  /** Boolean projection — the PIN hash itself never reaches the FE. */
  transactionPinSet?: boolean;
  /** The signed-in session's idle limit, from sign-in (batch 3B). */
  idleTimeoutSeconds?: number;
  transactionPinUpdatedAt?: string | null;

  /** Real `/files/<key>` URL from the storage service. `null` when unset.
   *  Distinct from the legacy `avatarUrl` (which some surfaces still read);
   *  we keep both during the rollout and pick this one when present. */
  profilePhotoUrl?: string | null;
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
