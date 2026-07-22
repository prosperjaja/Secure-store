"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import {
  CreateWmClientPayload,
  extractWmClientConflict,
} from "../../api/types/wm";
import { notifyError, notifySuccess } from "../../lib/notifications";

export { extractWmClientCredentials } from "../../api/types/wm";

export const useCreateWmClient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateWmClientPayload) => {
      const { data } = await wmRoutes.createClient(payload);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["wm", "clients"] });
      notifySuccess(data, "Client registered");
    },
    onError: (error) => {
      // Structured NIN/BVN uniqueness 409s are handled inline by the form
      // (field-level error + nudge to the "attach existing" flow). Only
      // fall through to the generic toast for everything else so we don't
      // duplicate the field message.
      if (extractWmClientConflict(error)) return;
      notifyError(error, "Could not register client");
    },
  });
};
