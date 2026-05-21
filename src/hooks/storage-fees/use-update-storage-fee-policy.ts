"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { storageFeeRoutes } from "../../api";
import { UpdateStorageFeePolicyPayload } from "../../api/types/storage-fees";
import { notifyError, notifySuccess } from "../../lib/notifications";

export const useUpdateStorageFeePolicy = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateStorageFeePolicyPayload;
    }) => {
      const { data } = await storageFeeRoutes.update(id, payload);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "storage-fees"] });
      notifySuccess(data, "Fee policy updated");
    },
    onError: (error) => notifyError(error, "Could not update fee policy"),
  });
};
