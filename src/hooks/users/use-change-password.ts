"use client";

import { useMutation } from "@tanstack/react-query";
import { userRoutes } from "../../api";
import { notifySuccess } from "../../lib/notifications";
import { ChangePasswordPayload } from "../../api/types/users";

/**
 * Three-proof change-password flow. Onerror handling is intentionally NOT
 * routed through the generic toast — the settings page branches on the
 * SEC_ERR code (wrong current password vs OTP issues) to surface inline
 * messages next to the offending field rather than a banner. Callers
 * inspect the error via extractSecurityError.
 */
export const useChangePassword = () =>
  useMutation({
    mutationFn: async (payload: ChangePasswordPayload) => {
      const { data } = await userRoutes.changePassword(payload);
      return data.responseData;
    },
    onSuccess: (data) => {
      notifySuccess(data?.message ?? "Password updated.", "Password changed");
    },
  });
