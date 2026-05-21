"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { UpdateWmClientPayload } from "../../api/types/wm";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { wmClientDetailKey } from "./use-wm-client";

export const useUpdateWmClient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateWmClientPayload;
    }) => {
      const { data } = await wmRoutes.updateClient(id, payload);
      return data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["wm", "clients"] });
      queryClient.invalidateQueries({
        queryKey: wmClientDetailKey(variables.id),
      });
      notifySuccess(data, "Client updated");
    },
    onError: (error) => notifyError(error, "Could not update client"),
  });
};
