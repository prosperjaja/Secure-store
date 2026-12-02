"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { adminGlobalRoutes } from "../../api";
import { API_ERR } from "../../api/types/common";
import { formatDateTime } from "../../lib/format";
import {
  errorCode,
  notifyError,
  notifySuccess,
} from "../../lib/notifications";
import { TENANTS_KEY } from "./use-tenants";

/**
 * Person-level suspension (GLOBAL_ADMIN). Orthogonal to tenant suspension:
 * this disables one individual — their colleagues and their organisation
 * carry on. Existing JWTs stay valid until they expire; the block applies
 * at next sign-in.
 */
export const useDisableUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      reason,
    }: {
      userId: string;
      reason?: string;
    }) => {
      const { data } = await adminGlobalRoutes.disableUser(userId, { reason });
      return data.responseData;
    },
    onSuccess: (user) => {
      notifySuccess(
        `${user?.firstName ?? "The user"} ${user?.lastName ?? ""}`.trim() +
          " can no longer sign in.",
        "Account disabled",
      );
      queryClient.invalidateQueries({ queryKey: TENANTS_KEY });
      queryClient.invalidateQueries({ queryKey: ["admin", "activity"] });
    },
    onError: (error) => notifyError(error, "Could not disable this account"),
  });
};

export const useEnableUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      const { data } = await adminGlobalRoutes.enableUser(userId);
      return data.responseData;
    },
    onSuccess: (user) => {
      notifySuccess(
        `${user?.firstName ?? "The user"} ${user?.lastName ?? ""}`.trim() +
          " can sign in again.",
        "Account re-enabled",
      );
      queryClient.invalidateQueries({ queryKey: TENANTS_KEY });
      queryClient.invalidateQueries({ queryKey: ["admin", "activity"] });
    },
    onError: (error) => notifyError(error, "Could not re-enable this account"),
  });
};

/**
 * Recovery: email someone a link to set their password, at their contact
 * email: the standard reset link, or a new invite for someone who has
 * never signed in. Audited.
 */
export const useSendPasswordReset = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userId: string) => {
      const { data } = await adminGlobalRoutes.sendPasswordReset(userId);
      return data.responseData;
    },
    onSuccess: (res) => {
      const invite = res.purpose === "INVITE";
      notifySuccess(
        `We emailed ${
          invite ? "a link to set their password" : "a reset link"
        } to ${res.sentTo}. It works until ${formatDateTime(res.expiresAt)}.`,
        invite ? "Link sent" : "Reset link sent",
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "activity"] });
    },
    onError: (error) => {
      // The shared copy for USER_INACTIVE is written for the person who
      // was disabled; here the admin can fix it themselves.
      if (errorCode(error) === API_ERR.USER_INACTIVE) {
        notifyError(
          "This account is disabled. Enable it first, then send the link.",
          "Account disabled",
        );
        queryClient.invalidateQueries({ queryKey: TENANTS_KEY });
        return;
      }
      notifyError(error, "Couldn't send the reset link");
    },
  });
};

/**
 * Recovery: correct where someone's reset links, codes and notices go.
 * Their sign-in email doesn't change. Audited.
 */
export const useUpdateContactEmail = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      contactEmail,
    }: {
      userId: string;
      contactEmail: string;
    }) => {
      const { data } = await adminGlobalRoutes.updateContactEmail(userId, {
        contactEmail,
      });
      return data.responseData;
    },
    onSuccess: (user, { contactEmail }) => {
      const name = `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim();
      notifySuccess(
        `${name ? `${name}'s` : "Their"} reset links and notices now go to ${
          user?.contactEmail ?? contactEmail
        }. Their sign-in email hasn't changed.`,
        "Contact email updated",
      );
      queryClient.invalidateQueries({ queryKey: TENANTS_KEY });
      queryClient.invalidateQueries({ queryKey: ["admin", "activity"] });
    },
    onError: (error) => notifyError(error, "Couldn't update the contact email"),
  });
};
