"use client";

import { useMutation } from "@tanstack/react-query";
import { withdrawalRoutes } from "../../api";
import { notifyError } from "../../lib/notifications";
import { CreateWithdrawalPayload } from "../../api/types/withdrawals";

export const useCreateWithdrawal = () =>
  useMutation({
    mutationFn: async (payload: CreateWithdrawalPayload) => {
      const { data } = await withdrawalRoutes.create(payload);
      return data.responseData;
    },
    onError: (error) => notifyError(error, "Could not create withdrawal"),
  });
