export type ApiUserRole =
  | "GLOBAL_ADMIN"
  | "TENANT_ADMIN"
  | "WAREHOUSE_MANAGER"
  | "FINANCIER"
  | "CLIENT";

export interface ApiUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  /** New on the unified /users/me + /me projection — optional middle name. */
  middleName?: string | null;
  /**
   * Legacy alias for `phoneNumber`. Older surfaces still ship `phone`; the
   * unified projection now ships `phoneNumber`. normalizeUser picks
   * whichever is present.
   */
  phone?: string;
  /** Canonical phone field on the unified projection. */
  phoneNumber?: string | null;
  /** Real mailbox for OTPs / resets. Distinct from `email` (the alias). */
  contactEmail?: string | null;
  /** Single-role form (current backend). */
  role?: ApiUserRole;
  /** Multi-role form (planned backend update). */
  roles?: ApiUserRole[];
  tenantId?: string;
  warehouseId?: string;
  isActive?: boolean;
  avatarUrl?: string;
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;

  /* ─── Transaction-PIN + 2FA security posture (exposed on /auth/me) ─── */
  /** Whether the user has opted into per-transaction OTP gating. */
  twoFactorEnabled?: boolean;
  /** ISO timestamp 2FA was last enabled — null if never enabled. */
  twoFactorEnabledAt?: string | null;
  /** Boolean projection of PIN-hash presence — the hash itself never ships. */
  transactionPinSet?: boolean;
  /** ISO timestamp the PIN was last set/rotated — null when no PIN. */
  transactionPinUpdatedAt?: string | null;

  /**
   * Self-uploaded profile photo. Real `/files/<key>` URL from POST
   * /storage/upload (kind=PROFILE_PHOTO), or `null` when unset. The BE's
   * `assertOwnedUrls` gate on PATCH /users/me ensures only storage URLs
   * can be written here — no random external URLs stick.
   */
  profilePhotoUrl?: string | null;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponseData {
  access_token: string;
  refresh_token?: string;
  user: ApiUser;
}

export interface RefreshTokenPayload {
  refresh_token: string;
}

export interface RefreshTokenResponseData {
  access_token: string;
  refresh_token?: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export type MeResponse = ApiUser;

/* ────────────── Warehouse-mediated sign-in (shared credential) ──────────────
 *
 * Three calls flow the WM from the shared warehouse credential to a normal
 * personal JWT:
 *
 *   1) POST /auth/warehouse-login           { email, password }
 *      → mustChangePassword=true  → returns `changeToken` (10-min TTL,
 *                                   only valid for /change-password)
 *      → mustChangePassword=false → returns managers[] + `selectToken`
 *                                   (10-min TTL, only valid for /select-manager)
 *
 *   2) POST /auth/warehouse-login/change-password   { changeToken, newPassword }
 *      → returns the same shape as the mustChangePassword=false response,
 *        ready for step 3.
 *
 *   3) POST /auth/warehouse-login/select-manager    { selectToken, managerId }
 *      → returns { access_token, user }. The JWT's `sub` is the picked
 *        manager's userId, so every CurrentUser-based read keeps attributing
 *        work to the specific human.
 *
 * Abandoning the flow at any point forces starting over: changeToken /
 * selectToken are short-lived and single-purpose.
 */

export interface WarehouseLoginPayload {
  email: string;
  password: string;
}

export interface WarehouseLoginWarehouseRef {
  id: string;
  name: string;
  code?: string;
}

export interface WarehouseLoginManager {
  id: string;
  name: string;
  managerCode?: string | null;
  profilePhotoUrl?: string | null;
}

/**
 * Discriminated by `mustChangePassword`. When `true`, only `changeToken`
 * is usable — the manager list is withheld until the password is rotated.
 */
export type WarehouseLoginResponse =
  | {
      mustChangePassword: true;
      warehouse: WarehouseLoginWarehouseRef;
      changeToken: string;
    }
  | {
      mustChangePassword: false;
      warehouse: WarehouseLoginWarehouseRef;
      managers: WarehouseLoginManager[];
      selectToken: string;
    };

export interface WarehouseChangePasswordPayload {
  changeToken: string;
  newPassword: string;
}

/**
 * The change-password response is identical to the
 * mustChangePassword=false branch above — same `selectToken` contract,
 * same manager list, ready to drive step 3.
 */
export interface WarehouseChangePasswordResponse {
  mustChangePassword: false;
  warehouse: WarehouseLoginWarehouseRef;
  managers: WarehouseLoginManager[];
  selectToken: string;
}

export interface WarehouseSelectManagerPayload {
  selectToken: string;
  managerId: string;
}

/**
 * Final step issues the real session JWT. The `user` payload matches the
 * normal login shape so the rest of the auth context flow is unchanged —
 * the only new claim on the JWT is `warehouseId`, marking the session as
 * warehouse-mediated. `sub` is still the manager's personal userId.
 */
export interface WarehouseSelectManagerResponse {
  access_token: string;
  refresh_token?: string;
  user: ApiUser;
}
