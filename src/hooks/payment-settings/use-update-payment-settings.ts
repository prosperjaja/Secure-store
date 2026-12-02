"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { paymentSettingsRoutes } from "../../api/endpoints/payment-settings";
import {
  PaymentSettings,
  UpdatePaymentSettingsPayload,
  describeAccount,
  formatPaymentAmount,
} from "../../api/types/payment-settings";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { paymentError, settlePaymentSettings } from "./shared";

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/** Toast copy for a successful change, from what was sent and the
 *  settings the API returned. */
const successCopy = (
  payload: UpdatePaymentSettingsPayload,
  settings: PaymentSettings | null | undefined
): { title: string; message: string } => {
  const warehouses = settings?.warehouses ?? [];

  if (payload.destination === null) {
    // Warehouses without their own account lost the only one they had.
    const uncovered = warehouses.filter((w) => !w.destination).length;
    return {
      title: "Payment account removed",
      message:
        warehouses.length > 0 && uncovered === 0
          ? "Every warehouse has its own account, so clients see no change."
          : warehouses.length > 0
            ? `Clients of ${plural(uncovered, "warehouse", "warehouses")} now see only the amount and the reference.`
            : "Clients will see only the amount and the reference.",
    };
  }

  if (payload.destination) {
    const ownCount = warehouses.filter((w) => w.destination).length;
    return {
      title: "Payment account saved",
      message:
        ownCount > 0
          ? `Clients now pay into ${describeAccount(payload.destination)}, unless their warehouse has its own account.`
          : `Clients now pay into ${describeAccount(payload.destination)}.`,
    };
  }

  const fee = payload.handlingFee ?? 0;
  return {
    title: "Handling fee updated",
    message:
      fee === 0
        ? "New withdrawals have no handling fee."
        : `New withdrawals add ${formatPaymentAmount(fee, settings?.currency)}.`,
  };
};

const errorTitle = (payload: UpdatePaymentSettingsPayload) =>
  payload.destination === null
    ? "Couldn't remove the payment account"
    : payload.destination
      ? "Couldn't save the payment account"
      : "Couldn't update the handling fee";

/**
 * PUT /admin/payment-settings: the handling fee and/or the organisation's
 * account (`destination: null` removes it).
 */
export const useUpdatePaymentSettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdatePaymentSettingsPayload) => {
      const { data } = await paymentSettingsRoutes.update(payload);
      return data.responseData;
    },
    onSuccess: (settings, payload) => {
      settlePaymentSettings(queryClient, settings, {
        accountChanged: payload.destination !== undefined,
      });
      const { title, message } = successCopy(payload, settings);
      notifySuccess(message, title);
    },
    onError: (error, payload) =>
      notifyError(paymentError(error), errorTitle(payload)),
  });
};
