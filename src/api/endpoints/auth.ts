import { api } from "../../lib/axios-config";
import { ApiResponse } from "../types/common";
import {
  ForgotPasswordPayload,
  LoginPayload,
  LoginResponseData,
  MeResponse,
  ResetPasswordPayload,
  WarehouseChangePasswordPayload,
  WarehouseChangePasswordResponse,
  WarehouseLoginPayload,
  WarehouseLoginResponse,
  WarehouseSelectManagerPayload,
  WarehouseSelectManagerResponse,
} from "../types/auth";

export const authRoutes = {
  login: (data: LoginPayload) =>
    api.post<ApiResponse<LoginResponseData>>("/auth/login", data),

  /**
   * Ends the session on the backend too. It carries the session's own token,
   * since sign-out clears the stored one straight after, and `keepalive`, so
   * it still goes out when a new page loads at once. Nothing waits on it.
   */
  logout: (token: string) =>
    api.post<ApiResponse<null>>("/auth/logout", undefined, {
      headers: { Authorization: `Bearer ${token}` },
      adapter: ["fetch", "xhr"],
      fetchOptions: { keepalive: true },
    }),

  forgotPassword: (data: ForgotPasswordPayload) =>
    api.post<ApiResponse<null>>("/auth/forgot-password", data),

  resetPassword: (data: ResetPasswordPayload) =>
    api.post<ApiResponse<null>>("/auth/reset-password", data),

  /**
   * Reads the current user via `/users/me` — the canonical user-projection
   * endpoint. The backend's `/auth/me` historically had a narrower body
   * that didn't include `transactionPinSet` / `twoFactorEnabled`, so the
   * settings PIN/2FA badges and the transaction-auth gate were stuck on
   * stale state after a page refresh. `/users/me` now ships the same
   * fields plus the rest of the profile — see backend note on the
   * MeController vs UsersController split.
   */
  me: () => api.get<ApiResponse<MeResponse>>("/users/me"),

  /**
   * Step 1 of warehouse-mediated sign-in: validate the shared warehouse
   * credential. Returns either a `changeToken` (when the warehouse is
   * flagged `mustChangePassword=true`) or a `selectToken` + manager list
   * ready for Step 3.
   */
  warehouseLogin: (data: WarehouseLoginPayload) =>
    api.post<ApiResponse<WarehouseLoginResponse>>(
      "/auth/warehouse-login",
      data
    ),

  /**
   * Step 1b: exchange the short-lived `changeToken` for a freshly-rotated
   * password + a `selectToken` ready for Step 3.
   */
  warehouseChangePassword: (data: WarehouseChangePasswordPayload) =>
    api.post<ApiResponse<WarehouseChangePasswordResponse>>(
      "/auth/warehouse-login/change-password",
      data
    ),

  /**
   * Step 2: the WM picks themselves from the warehouse's roster. The
   * `selectToken` is consumed and the response carries the final session
   * JWT scoped to the picked manager's userId.
   */
  warehouseSelectManager: (data: WarehouseSelectManagerPayload) =>
    api.post<ApiResponse<WarehouseSelectManagerResponse>>(
      "/auth/warehouse-login/select-manager",
      data
    ),
};
