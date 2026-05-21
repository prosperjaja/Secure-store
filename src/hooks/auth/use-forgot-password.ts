"use client";

import { useMutation } from "@tanstack/react-query";
import { AxiosError } from "axios";

import { authRoutes } from "../../api";
import { ForgotPasswordPayload } from "../../api/types/auth";
import { notifyError } from "../../lib/notifications";

/**
 * Generic copy the UI shows regardless of whether the email exists. Matches
 * the backend's enumeration-proof contract — we never reveal account
 * existence to the caller.
 */
export const FORGOT_PASSWORD_GENERIC_MESSAGE =
  "If an account exists for that email, a password reset link has been sent.";

/**
 * Loose shape covering both the new `{ success, message }` contract and the
 * legacy `{ responseMessage }` wrapper. Either form lets the UI surface the
 * backend's wording when present, falling back to the generic message.
 */
interface ForgotPasswordResponse {
  success?: boolean;
  message?: string;
  responseMessage?: string;
}

export const useForgotPassword = () => {
  return useMutation({
    mutationFn: async (payload: ForgotPasswordPayload) => {
      const { data } = await authRoutes.forgotPassword(payload);
      return data as unknown as ForgotPasswordResponse;
    },
    onError: (error) => {
      // The backend's success path always returns 200; treat anything that
      // lands here as a transport / server fault rather than "no such email".
      if (error instanceof AxiosError && !error.response) {
        notifyError(error, "Couldn't reach the server");
        return;
      }
      notifyError(error, "Something went wrong");
    },
  });
};
