"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

import { referencePriceRoutes } from "../../api/endpoints/reference-prices";
import { API_ERR } from "../../api/types/common";
import {
  ReferencePrice,
  SetReferencePricePayload,
} from "../../api/types/reference-prices";
import { errorCode, notifyError } from "../../lib/notifications";
import { referencePriceKeys } from "./use-reference-prices";

/** Codes the set-price form shows inline instead of as a toast. */
export const INLINE_PRICE_ERRORS: readonly string[] = [
  API_ERR.PRICE_UNIT_MISMATCH,
  API_ERR.PRICE_DATE_IN_PAST,
];

/**
 * Sets a commodity's reference price. The caller shows the success message
 * (it knows the commodity's name) and the inline errors above.
 */
export const useSetReferencePrice = () => {
  const queryClient = useQueryClient();

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: referencePriceKeys.all });
    // Market worth shown on receipts (client pledge form) uses the price.
    queryClient.invalidateQueries({ queryKey: ["receipts", "valuation"] });
  };

  return useMutation({
    mutationFn: async (
      payload: SetReferencePricePayload,
    ): Promise<ReferencePrice> => {
      const { data } = await referencePriceRoutes.set(payload);
      return data.responseData;
    },
    onSuccess: refresh,
    onError: (error) => {
      const code = errorCode(error);
      const status =
        error instanceof AxiosError ? error.response?.status : undefined;
      // The commodity changed or went away since the list loaded.
      if (code === API_ERR.PRICE_UNIT_MISMATCH || status === 404) refresh();
      if (code && INLINE_PRICE_ERRORS.includes(code)) return;
      notifyError(error, "Couldn't save the price");
    },
  });
};
