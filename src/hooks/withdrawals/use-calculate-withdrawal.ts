"use client";

import { useMutation } from "@tanstack/react-query";
import { withdrawalRoutes } from "../../api";
import { notifyError } from "../../lib/notifications";
import { CalculateWithdrawalPayload } from "../../api/types/withdrawals";

export const useCalculateWithdrawal = () =>
  useMutation({
    mutationFn: async (payload: CalculateWithdrawalPayload) => {
      const { data } = await withdrawalRoutes.calculate(payload);
      return data.responseData;
    },
    onError: (error) => notifyError(error, "Could not calculate fees"),
  });
