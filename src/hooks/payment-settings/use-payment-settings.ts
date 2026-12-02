"use client";

import { useQuery } from "@tanstack/react-query";

import { paymentSettingsRoutes } from "../../api/endpoints/payment-settings";
import { PaymentSettings } from "../../api/types/payment-settings";
import { useAuth } from "../../contexts/auth-context";

export const PAYMENT_SETTINGS_KEY = ["admin", "payment-settings"] as const;

/** Fills in the lists and nulls the screens rely on. */
export const normalisePaymentSettings = (
  raw: PaymentSettings | null | undefined
): PaymentSettings => {
  if (!raw) throw new Error("The payment settings response was empty.");
  return {
    // A decimal string today; stay a string even if it arrives as a number.
    handlingFee: String(raw.handlingFee ?? ""),
    currency: raw.currency || "NGN",
    destination: raw.destination ?? null,
    warehouses: (raw.warehouses ?? []).map((w) => ({
      ...w,
      code: w.code ?? null,
      destination: w.destination ?? null,
      effective: w.effective ?? null,
    })),
  };
};

/** The handling fee, the organisation's account and each warehouse's
 *  account (tenant admins). */
export const usePaymentSettings = () => {
  const { isAuthenticated } = useAuth();

  return useQuery<PaymentSettings>({
    queryKey: PAYMENT_SETTINGS_KEY,
    queryFn: async () => {
      const { data } = await paymentSettingsRoutes.get();
      return normalisePaymentSettings(data.responseData);
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
};
