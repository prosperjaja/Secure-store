"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { managerRoutes } from "../../api";
import {
  CreateManagerPayload,
  CreateManagerResponse,
  ManagerCredentials,
} from "../../api/types/managers";
import { notifyError, notifySuccess } from "../../lib/notifications";

/**
 * Normalise whatever the backend returns into a single `credentials` object
 * the UI can render reliably. Credentials may be nested under `credentials`
 * or flattened on the response root — handle both.
 */
export const extractCredentials = (
  res: CreateManagerResponse | undefined
): ManagerCredentials | null => {
  if (!res) return null;
  if (res.credentials && typeof res.credentials === "object") {
    return res.credentials;
  }
  const { loginEmail, managerCode, temporaryPassword } = res;
  if (loginEmail || managerCode || temporaryPassword) {
    return { loginEmail, managerCode, temporaryPassword };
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
