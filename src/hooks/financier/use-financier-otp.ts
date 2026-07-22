"use client";

import { useMutation } from "@tanstack/react-query";

import { financierRoutes } from "../../api";
import { RequestFinancierOtpPayload } from "../../api/types/collateral";
import { notifyError } from "../../lib/notifications";

/** Request an OTP for a financier decision (accept pledge / approve release). */
export const useRequestFinancierOtp = () => {
  return useMutation({
    mutationFn: async (payload: RequestFinancierOtpPayload) => {
      const { data } = await financierRoutes.requestOtp(payload);
      return data.responseData;
    },
    onError: (error) => notifyError(error, "Could not send verification code"),
  });
};
