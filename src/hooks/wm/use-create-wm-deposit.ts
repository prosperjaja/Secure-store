"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { CreateWmDepositPayload } from "../../api/types/wm";
import { notifyError, notifySuccess } from "../../lib/notifications";

import { wmClientDetailKey } from "./use-wm-client";

export const useCreateWmDeposit = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateWmDepositPayload) => {
      const { data } = await wmRoutes.createDeposit(payload);
      return data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: wmClientDetailKey(variables.clientId),
      });
      queryClient.invalidateQueries({ queryKey: ["wm", "clients"] });
      notifySuccess(
        data,
        "Deposit submitted — pending tenant-admin approval"
      );
    },
    onError: (error) => notifyError(error, "Could not create deposit"),
  });
};
