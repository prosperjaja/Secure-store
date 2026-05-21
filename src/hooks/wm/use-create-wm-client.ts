"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { CreateWmClientPayload } from "../../api/types/wm";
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
    onError: (error) => notifyError(error, "Could not register client"),
  });
};
