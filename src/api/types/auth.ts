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
  phone?: string;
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
