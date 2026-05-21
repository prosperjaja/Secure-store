"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { managerRoutes } from "../../api";
import { UpdateManagerPayload } from "../../api/types/managers";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { managerDetailKey } from "./use-manager";

export const useUpdateManager = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateManagerPayload;
    }) => {
      const { data } = await managerRoutes.update(id, payload);
      return data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "managers"] });
      queryClient.invalidateQueries({ queryKey: managerDetailKey(variables.id) });
      notifySuccess(data, "Manager updated");
    },
    onError: (error) => notifyError(error, "Could not update manager"),
  });
};
