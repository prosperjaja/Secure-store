"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { adminFinancierRoutes } from "../../api";
import { ForceReleasePayload } from "../../api/types/collateral";
import { notifyError, notifySuccess } from "../../lib/notifications";

/** GLOBAL_ADMIN court-order override: lifts a lien outside the financier
 *  approval flow. Requires a reason and the court-order document. */
export const useForceReleaseLien = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      lienId,
      ...payload
    }: ForceReleasePayload & { lienId: string }) => {
      const { data } = await adminFinancierRoutes.forceReleaseLien(
        lienId,
        payload,
      );
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess(
        "Lien force-released. Both the financier and the client have been notified.",
        "Force release recorded",
      );
      queryClient.invalidateQueries({ queryKey: ["financier", "liens"] });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
    },
    onError: (error) => notifyError(error, "Could not force-release lien"),
  });
};
