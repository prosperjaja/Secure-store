import { api } from "../../lib/axios-config";
import { ApiResponse } from "../types/common";
import {
  ClearTransactionPinPayload,
  Disable2FAPayload,
  Disable2FAResponse,
  Enable2FAPayload,
  Enable2FAResponse,
  RequestOtpPayload,
  RequestOtpResponse,
  RotateTransactionPinPayload,
  SetTransactionPinPayload,
} from "../types/security";

/**
 * /me/transaction-pin + /me/two-factor/* + /me/transactions/request-otp.
 *
 * The PIN hash never ships in either direction — only the presence boolean
 * `transactionPinSet` exposed on /auth/me. Everything else here is a side
 * effect on the user's security posture and returns either the updated
 * state (enable/disable 2FA) or a generic success body (PIN ops).
 */
export const securityRoutes = {
  /* ─── PIN lifecycle ─── */
  setPin: (data: SetTransactionPinPayload) =>
    api.post<ApiResponse<{ success: boolean; message: string }>>(
      "/me/transaction-pin",
      data
    ),

  rotatePin: (data: RotateTransactionPinPayload) =>
    api.patch<ApiResponse<{ success: boolean; message: string }>>(
      "/me/transaction-pin",
      data
    ),

  /**
   * Clears the PIN. 400 with `code: 'PIN_LOCKED_BY_2FA'` when 2FA is on —
   * the FE checks the error code and redirects the user to the 2FA toggle
   * instead of showing a generic error.
   */
  clearPin: (data: ClearTransactionPinPayload) =>
    api.delete<ApiResponse<{ success: boolean; message: string }>>(
      "/me/transaction-pin",
      { data }
    ),

  /* ─── 2FA enable / disable ─── */
  enable2FA: (data: Enable2FAPayload) =>
    api.post<ApiResponse<Enable2FAResponse>>("/me/two-factor/enable", data),

  /**
   * Requires a fresh OTP (purpose=DISABLE_2FA). PIN is intentionally *not*
   * required here — disabling 2FA is an account-settings action gated by
   * password + OTP, not by PIN.
   */
  disable2FA: (data: Disable2FAPayload) =>
    api.post<ApiResponse<Disable2FAResponse>>("/me/two-factor/disable", data),

  /* ─── OTP request (client-self) ─── */
  /**
   * Asks the backend to mint and deliver an OTP to the caller's registered
   * channel for the given purpose. Always 200 — even when the caller has
   * 2FA off — so callers can't probe other users' 2FA state. When 2FA is
   * off the response carries `expiresInSeconds: 0` and `deliveredTo: null`.
   */
  requestOtp: (data: RequestOtpPayload) =>
    api.post<ApiResponse<RequestOtpResponse>>(
      "/me/transactions/request-otp",
      data
    ),
};

/**
 * WM mirror of `requestOtp`. The OTP is delivered to the **client**, not
 * the WM — the client reads it back to the WM verbally at the desk.
 * Scope-checked on the backend (WM must be assigned to a warehouse the
 * client has receipts in).
 */
export const wmSecurityRoutes = {
  requestClientOtp: (clientId: string, data: RequestOtpPayload) =>
    api.post<ApiResponse<RequestOtpResponse>>(
      `/manager/clients/${clientId}/transactions/request-otp`,
      data
    ),
};
