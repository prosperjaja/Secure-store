export interface UserMe {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  middleName?: string | null;
  phoneNumber?: string | null;
  /**
   * Real mailbox for OTPs, password resets, deep-link notifications.
   * Distinct from `email`, which is the @securestore.com login alias.
   * Read-only on this surface — changing it reroutes every future OTP,
   * so the BE deliberately omits it from the update DTO; a step-up flow
   * (mirror of CHANGE_PASSWORD) will land it when ready.
   */
  contactEmail?: string | null;
  roleId?: string;
  role?: string;
  /**
   * Self-uploaded profile photo. Real `/files/<key>` URL or `null` when
   * unset. Settled by `PATCH /users/me { profilePhotoUrl }` — sending ""
   * clears it, omitting the key leaves it untouched. The same call also
   * mirrors the URL onto `ClientProfile.profilePhotoUrl` in a $transaction
   * when the user is a client, so the WM's view of them stays in sync.
   */
  profilePhotoUrl?: string | null;
  /** A client's own code (e.g. "CLT-2026-0001"), for the ID card and the
   *  profile; null for staff. */
  clientCode?: string | null;
}

export interface UpdateUserPayload {
  firstName?: string;
  lastName?: string;
  /** Optional, kept separate from first/last for cultures that use it. */
  middleName?: string | null;
  /** E.164 or local — BE accepts the same shape as the create-client form. */
  phoneNumber?: string | null;
  /**
   * Self-uploaded profile photo.
   *  - A real `/files/<key>` URL from POST /storage/upload sets it.
   *  - The empty string "" clears it (the BE service normalises "" → null).
   *  - Omitting the key leaves the existing value untouched.
   *
   * BE runs `storage.assertOwnedUrls` here, so any URL not produced by our
   * own upload endpoint is rejected with 400. The same call mirrors the
   * URL onto `ClientProfile.profilePhotoUrl` for clients so the WM's view
   * doesn't drift.
   */
  profilePhotoUrl?: string | null;
  /**
   * `contactEmail` is intentionally NOT here — changing it reroutes every
   * future OTP and password-reset link, which deserves the same step-up
   * gate as CHANGE_PASSWORD (request OTP to the current contactEmail,
   * verify, then swap). Today the FE points users at support for that.
   */
}

/**
 * Three-proof change-password gate. The backend's `/me/change-password` and
 * `/users/me/change-password` controllers both require a fresh OTP issued via
 * `POST /me/transactions/request-otp { purpose: "CHANGE_PASSWORD" }` —
 * required even when the user's 2FA-on-transactions is off, because
 * CHANGE_PASSWORD lives on the backend's `ALWAYS_REQUIRE_OTP` list. The OTP
 * lands in the user's `contactEmail`, not their `@securestore.com` alias.
 */
export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  otp: string;
}

export interface ChangePasswordResponse {
  success: boolean;
  message?: string;
}

export interface UserPreferences {
  emailNotifications: boolean;
  smsNotifications: boolean;
}

export type MeProfile = UserMe;
