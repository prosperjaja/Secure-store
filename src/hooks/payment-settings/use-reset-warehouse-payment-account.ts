"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { paymentSettingsRoutes } from "../../api/endpoints/payment-settings";
import { describeAccount } from "../../api/types/payment-settings";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { isNotFound, paymentError, settlePaymentSettings } from "./shared";
import { PAYMENT_SETTINGS_KEY } from "./use-payment-settings";

/** DELETE /admin/payment-settings/warehouses/:id: drops the warehouse's
 *  own account, so its clients pay into the organisation's. */
export const useResetWarehousePaymentAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (warehouse: { id: string; name: string }) => {
      const { data } = await paymentSettingsRoutes.resetWarehouse(warehouse.id);
      return data.responseData;
    },
    onSuccess: (settings, warehouse) => {
      settlePaymentSettings(queryClient, settings, { accountChanged: true });
      // The warehouse now falls back on the organisation's account.
      const fallback = settings?.destination;
      if (fallback) {
        notifySuccess(
          `Clients of ${warehouse.name} now pay into ${describeAccount(fallback)}.`,
          "Back on the organisation's account"
        );
      } else {
        notifySuccess(
          `Clients of ${warehouse.name} now see only the amount and the reference.`,
          "Own account removed"
        );
      }
    },
    onError: (error, warehouse) => {
      if (isNotFound(error)) {
        void queryClient.invalidateQueries({ queryKey: PAYMENT_SETTINGS_KEY });
      }
      notifyError(
        paymentError(error, {
          notFound: `${warehouse.name} is no longer in your organisation. The list has been refreshed.`,
        }),
        `Couldn't reset the account for ${warehouse.name}`
      );
    },
  });
};
