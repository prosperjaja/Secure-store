"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { adminGlobalRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";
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
