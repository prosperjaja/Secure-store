"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { referencePriceRoutes } from "../../api/endpoints/reference-prices";
import { CancelReferencePriceResponse } from "../../api/types/reference-prices";
import { notifyError } from "../../lib/notifications";
import { referencePriceKeys } from "./use-reference-prices";

/**
 * Cancels a scheduled reference price before it starts
 * (`DELETE /admin/reference-prices/:id`, audited). The caller shows the
 * success message; a price that started meanwhile answers 409
 * PRICE_ALREADY_EFFECTIVE, and one already cancelled 404. Either way the
 * lists refresh.
 */
export const useCancelReferencePrice = () => {
  const queryClient = useQueryClient();

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: referencePriceKeys.all });

  return useMutation({
    mutationFn: async (
      priceId: string,
    ): Promise<CancelReferencePriceResponse> => {
      const { data } = await referencePriceRoutes.cancel(priceId);
      return data.responseData;
    },
    onSuccess: refresh,
    onError: (error) => {
      refresh();
      notifyError(error, "Couldn't cancel the price");
    },
  });
};
