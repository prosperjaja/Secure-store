"use client";

import { useMutation } from "@tanstack/react-query";

import { authRoutes } from "../../api";
import { ResetPasswordPayload } from "../../api/types/auth";

/**
 * Single user-facing message for every failure mode — bad token, used token,
 * expired token. The backend deliberately collapses them so the UI doesn't
 * leak which case it is; we mirror that here.
 */
export const RESET_PASSWORD_GENERIC_ERROR =
  "Reset link is invalid or has expired. Request a new one.";

interface ResetPasswordResponse {
  success?: boolean;
  message?: string;
  responseMessage?: string;
}

/**
 * Component-driven: leaves notification + navigation to the caller so the
 * reset screen can flip into an inline error state with a "request a new
 * link" CTA rather than firing a toast and disappearing.
 */
export const useResetPassword = () => {
  return useMutation({
    mutationFn: async (payload: ResetPasswordPayload) => {
      const { data } = await authRoutes.resetPassword(payload);
      return data as unknown as ResetPasswordResponse;
    },
  });
};
