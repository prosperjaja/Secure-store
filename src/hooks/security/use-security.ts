"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { securityRoutes, wmSecurityRoutes } from "../../api";
import {
  ClearTransactionPinPayload,
  Disable2FAPayload,
  Enable2FAPayload,
  RequestOtpPayload,
  RotateTransactionPinPayload,
  SetTransactionPinPayload,
} from "../../api/types/security";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { useAuth } from "../../contexts/auth-context";
import { ME_QUERY_KEY } from "../auth/use-me";

/**
 * After any mutation that flips `transactionPinSet` or `twoFactorEnabled`,
 * /auth/me's payload changes. Re-fetch it so the settings UI and the
 * downstream transaction-auth gates pick up the new state without a page
 * refresh.
 */
const invalidateMe = (queryClient: ReturnType<typeof useQueryClient>) =>
  queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });

/**
 * Apply an optimistic patch to the in-context user. Used because the
 * backend's /auth/me payload may not yet carry the new security fields —
 * patching locally means the UI flips immediately on a successful PIN/2FA
 * mutation rather than waiting for the deploy. Once /me does ship them
 * the next refetch reconciles transparently (the values match).
 */
const useOptimisticUserPatch = () => {
  const { user, updateUser } = useAuth();
  return (patch: Partial<typeof user>) => {
    if (!user) return;
    updateUser({ ...user, ...patch });
  };
};

/* ─── PIN ─── */

export const useSetTransactionPin = () => {
  const queryClient = useQueryClient();
  const patch = useOptimisticUserPatch();
  return useMutation({
    mutationFn: async (payload: SetTransactionPinPayload) => {
      const { data } = await securityRoutes.setPin(payload);
      return data.responseData;
    },
    onSuccess: () => {
      patch({ transactionPinSet: true });
      invalidateMe(queryClient);
      notifySuccess("Transaction PIN set.", "PIN updated");
    },
    onError: (error) => notifyError(error, "Couldn't set transaction PIN"),
  });
};

export const useRotateTransactionPin = () => {
  const queryClient = useQueryClient();
  const patch = useOptimisticUserPatch();
  return useMutation({
    mutationFn: async (payload: RotateTransactionPinPayload) => {
      const { data } = await securityRoutes.rotatePin(payload);
      return data.responseData;
    },
    onSuccess: () => {
      // Already set; rotation just refreshes the "updated at" stamp. We
      // patch defensively in case the client had stale state.
      patch({ transactionPinSet: true });
      invalidateMe(queryClient);
      notifySuccess("Transaction PIN updated.", "PIN updated");
    },
    onError: (error) => notifyError(error, "Couldn't update transaction PIN"),
  });
};

/**
 * Doesn't `notifyError` on the `PIN_LOCKED_BY_2FA` case — the settings UI
 * branches on that code inline ("disable 2FA first") rather than firing a
 * generic toast. Callers should inspect the error via `extractSecurityError`
 * and decide how to surface it.
 */
export const useClearTransactionPin = () => {
  const queryClient = useQueryClient();
  const patch = useOptimisticUserPatch();
  return useMutation({
    mutationFn: async (payload: ClearTransactionPinPayload) => {
      const { data } = await securityRoutes.clearPin(payload);
      return data.responseData;
    },
    onSuccess: () => {
      patch({ transactionPinSet: false });
      invalidateMe(queryClient);
      notifySuccess("Transaction PIN cleared.", "PIN removed");
    },
  });
};

/* ─── 2FA ─── */

export const useEnable2FA = () => {
  const queryClient = useQueryClient();
  const patch = useOptimisticUserPatch();
  return useMutation({
    mutationFn: async (payload: Enable2FAPayload) => {
      const { data } = await securityRoutes.enable2FA(payload);
      return data.responseData;
    },
    onSuccess: () => {
      patch({ twoFactorEnabled: true });
      invalidateMe(queryClient);
      notifySuccess(
        "Two-factor authentication is now on.",
        "2FA enabled"
      );
    },
    onError: (error) => notifyError(error, "Couldn't enable 2FA"),
  });
};

export const useDisable2FA = () => {
  const queryClient = useQueryClient();
  const patch = useOptimisticUserPatch();
  return useMutation({
    mutationFn: async (payload: Disable2FAPayload) => {
      const { data } = await securityRoutes.disable2FA(payload);
      return data.responseData;
    },
    onSuccess: () => {
      patch({ twoFactorEnabled: false });
      invalidateMe(queryClient);
      notifySuccess("Two-factor authentication turned off.", "2FA disabled");
    },
    // No onError toast: the disable modal shows OTP errors inline and
    // toasts the rest itself (one message, not two).
  });
};

/* ─── OTP request ─── */

/**
 * Client-self OTP request. Always 200 even when 2FA is off (the body
 * carries `expiresInSeconds: 0` in that case). We *don't* surface a
 * generic success toast — the gate UI surfaces "Code sent to m***@…"
 * inline, which is more useful than a toast.
 */
export const useRequestOtp = () =>
  useMutation({
    mutationFn: async (payload: RequestOtpPayload) => {
      const { data } = await securityRoutes.requestOtp(payload);
      return data.responseData;
    },
    onError: (error) => notifyError(error, "Couldn't send code"),
  });

/**
 * WM mirror — OTP is delivered to the *client*, not the WM. Caller passes
 * the client id once and gets back a request function bound to it.
 */
export const useRequestClientOtp = (clientId?: string) =>
  useMutation({
    mutationFn: async (payload: RequestOtpPayload) => {
      if (!clientId) {
        throw new Error("Client id is required to send an OTP on-behalf.");
      }
      const { data } = await wmSecurityRoutes.requestClientOtp(
        clientId,
        payload
      );
      return data.responseData;
    },
    onError: (error) => notifyError(error, "Couldn't send code to client"),
  });
