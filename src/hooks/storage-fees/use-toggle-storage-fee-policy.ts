"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { storageFeeRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";

/**
 * Single hook for both activate and deactivate so we can show a unified
 * pending state per row (e.g. spinner on the action button).
 */
export const useToggleStorageFeePolicy = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      activate,
    }: {
      id: string;
      activate: boolean;
    }) => {
      const { data } = activate
        ? await storageFeeRoutes.activate(id)
        : await storageFeeRoutes.deactivate(id);
      return data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "storage-fees"] });
      notifySuccess(
        data,
        variables.activate ? "Policy activated" : "Policy deactivated"
      );
    },
    onError: (error, variables) =>
      notifyError(
        error,
        variables.activate
          ? "Could not activate policy"
          : "Could not deactivate policy"
      ),
  });
};
