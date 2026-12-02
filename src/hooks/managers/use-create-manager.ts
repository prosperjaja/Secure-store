"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { managerRoutes } from "../../api";
import {
  CreateManagerPayload,
  CreateManagerResponse,
  ManagerCredentials,
  ResetPasswordResponse,
} from "../../api/types/managers";
import { notifyError, notifySuccess } from "../../lib/notifications";

const isResetResponse = (
  res: CreateManagerResponse | ResetPasswordResponse
): res is ResetPasswordResponse =>
  "passwordLink" in res && Boolean(res.passwordLink);

/**
 * Normalise whatever the backend returns into a single `credentials` object
 * the UI can render reliably. Credentials may be nested under `credentials`
 * or flattened on the response root — handle both. Where the link to set a
 * password went comes along as `invite`: the create's `invite`, or the
 * reset's `passwordLink`.
 */
export const extractCredentials = (
  res: CreateManagerResponse | ResetPasswordResponse | undefined
): ManagerCredentials | null => {
  if (!res) return null;
  if (isResetResponse(res)) {
    return res.credentials
      ? { ...res.credentials, invite: res.passwordLink }
      : null;
  }
  const invite = res.invite ?? null;
  if (res.credentials && typeof res.credentials === "object") {
    // The manager's id and code live on `manager`, not in `credentials`.
    const managerCode =
      res.credentials.managerCode ?? res.manager?.managerCode ?? undefined;
    return {
      ...res.credentials,
      ...(res.manager?.id ? { managerId: res.manager.id } : {}),
      ...(managerCode ? { managerCode } : {}),
      invite,
    };
  }
  const { loginEmail, managerCode } = res;
  if (loginEmail || managerCode) {
    return { loginEmail, managerCode, invite };
  }
  return null;
};

export const useCreateManager = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateManagerPayload) => {
      const { data } = await managerRoutes.create(payload);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "managers"] });
      notifySuccess(data, "Manager created");
    },
    onError: (error) => notifyError(error, "Could not create manager"),
  });
};
