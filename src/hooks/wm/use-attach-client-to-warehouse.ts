"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import {
  WmAttachClientPayload,
  extractWmClientConflict,
} from "../../api/types/wm";
import { notifyError, notifySuccess } from "../../lib/notifications";

/**
 * Attach an existing tenant client to one of the WM's warehouses. Call
 * only after `useClientLookup` returned `canAttach: true` and the WM has
 * confirmed the preview card.
 *
 * The BE returns `409 { code: "CLIENT_ALREADY_ATTACHED", attachmentId }`
 * when an active attachment already exists — treat that as success
 * upstream (per the BE controller note: "the FE should treat this as
 * success and navigate to the client detail"). The generic error toast
 * is suppressed for that specific 409 so the caller can branch cleanly.
 */
export const useAttachClientToWarehouse = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      warehouseId,
      payload,
    }: {
      warehouseId: string;
      payload: WmAttachClientPayload;
    }) => {
      const { data } = await wmRoutes.attachClientToWarehouse(
        warehouseId,
        payload,
      );
      return data.responseData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wm", "clients"] });
      queryClient.invalidateQueries({ queryKey: ["wm", "warehouses"] });
      notifySuccess(
        "Client is now visible in this warehouse's list.",
        "Client attached"
      );
    },
    onError: (error) => {
      // The already-attached case is handled inline by the caller — no
      // toast so we don't confuse a "you already did this" with a real
      // failure.
      if (extractWmClientConflict(error)) return;
      notifyError(error, "Could not attach client");
    },
  });
};
