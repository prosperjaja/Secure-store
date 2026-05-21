"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { storageFeeRoutes } from "../../api";
import { CreateStorageFeePolicyPayload } from "../../api/types/storage-fees";
import { notifyError, notifySuccess } from "../../lib/notifications";

export const useCreateStorageFeePolicy = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateStorageFeePolicyPayload) => {
      const { data } = await storageFeeRoutes.create(payload);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "storage-fees"] });
      notifySuccess(data, "Fee policy added");
    },
    onError: (error) => notifyError(error, "Could not add fee policy"),
  });
};
