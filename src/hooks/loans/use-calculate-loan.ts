"use client";

import { useMutation } from "@tanstack/react-query";
import { loanRoutes } from "../../api";
import { notifyError } from "../../lib/notifications";
import { CalculateLoanPayload } from "../../api/types/loans";

export const useCalculateLoan = () =>
  useMutation({
    mutationFn: async (payload: CalculateLoanPayload) => {
      const { data } = await loanRoutes.calculate(payload);
      return data.responseData;
    },
    onError: (error) => notifyError(error, "Could not calculate loan terms"),
  });
