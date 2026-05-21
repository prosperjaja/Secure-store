"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { managerRoutes } from "../../api";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { managerDetailKey } from "./use-manager";

export type ManagerStatusAction = "activate" | "deactivate" | "suspend";

const ACTION_LABELS: Record<ManagerStatusAction, string> = {
  activate: "Manager activated",
  deactivate: "Manager deactivated",
  suspend: "Manager suspended",
};

const ERROR_LABELS: Record<ManagerStatusAction, string> = {
  activate: "Could not activate manager",
  deactivate: "Could not deactivate manager",
  suspend: "Could not suspend manager",
};

/**
 * Single hook for the three lifecycle endpoints so we can drive per-row
 * spinner state from a single mutation and centralise the toasts.
 */
export const useManagerStatusAction = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      action,
    }: {
      id: string;
      action: ManagerStatusAction;
    }) => {
      const fn =
        action === "activate"
          ? managerRoutes.activate
          : action === "deactivate"
          ? managerRoutes.deactivate
          : managerRoutes.suspend;
      const { data } = await fn(id);
      return data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "managers"] });
      queryClient.invalidateQueries({ queryKey: managerDetailKey(variables.id) });
      notifySuccess(data, ACTION_LABELS[variables.action]);
    },
    onError: (error, variables) =>
      notifyError(error, ERROR_LABELS[variables.action]),
  });
};
