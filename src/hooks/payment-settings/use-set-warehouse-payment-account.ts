"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { paymentSettingsRoutes } from "../../api/endpoints/payment-settings";
import {
  PaymentDestinationInput,
  describeAccount,
} from "../../api/types/payment-settings";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { isNotFound, paymentError, settlePaymentSettings } from "./shared";
import { PAYMENT_SETTINGS_KEY } from "./use-payment-settings";

export type SetWarehouseAccountVars = {
  warehouse: { id: string; name: string };
  destination: PaymentDestinationInput;
};

/** PUT /admin/payment-settings/warehouses/:id: the warehouse's own
 *  account, used instead of the organisation's. */
export const useSetWarehousePaymentAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ warehouse, destination }: SetWarehouseAccountVars) => {
      const { data } = await paymentSettingsRoutes.setWarehouse(
        warehouse.id,
        destination
      );
      return data.responseData;
    },
    onSuccess: (settings, { warehouse, destination }) => {
      settlePaymentSettings(queryClient, settings, { accountChanged: true });
      notifySuccess(
        `Clients of ${warehouse.name} now pay into ${describeAccount(destination)}.`,
        "Warehouse account saved"
      );
    },
    onError: (error, { warehouse }) => {
      if (isNotFound(error)) {
        void queryClient.invalidateQueries({ queryKey: PAYMENT_SETTINGS_KEY });
      }
      notifyError(
        paymentError(error, {
          notFound: `${warehouse.name} is no longer in your organisation. The list has been refreshed.`,
        }),
        `Couldn't save the account for ${warehouse.name}`
      );
    },
  });
};
