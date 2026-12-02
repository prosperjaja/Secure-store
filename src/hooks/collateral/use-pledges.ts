"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { collateralRoutes } from "../../api";
import {
  CreatePledgePayload,
  FinancierSummary,
} from "../../api/types/collateral";
import { useAuth } from "../../contexts/auth-context";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { useIdempotencyKeys } from "../../lib/idempotency";

export const warehouseFinanciersKey = (warehouseId: string) =>
  ["financiers", "warehouse", warehouseId] as const;

/** Financiers with an ACTIVE link to the warehouse — the pledge picker. */
export const useFinanciersForWarehouse = (warehouseId?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<FinancierSummary[]>({
    queryKey: warehouseFinanciersKey(warehouseId ?? ""),
    queryFn: async () => {
      const { data } = await collateralRoutes.financiersForWarehouse(
        warehouseId as string,
      );
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(warehouseId),
  });
};

const invalidatePledgeCaches = (
  queryClient: ReturnType<typeof useQueryClient>,
) => {
  queryClient.invalidateQueries({ queryKey: ["receipts"] });
  queryClient.invalidateQueries({ queryKey: ["pledges"] });
};

export const useCreatePledge = () => {
  const queryClient = useQueryClient();
  // A re-sent pledge (a dropped connection) isn't made twice.
  const keys = useIdempotencyKeys();

  return useMutation({
    mutationFn: async (payload: CreatePledgePayload) => {
      const { data } = await collateralRoutes.createPledge(
        payload,
        keys.keyFor(payload),
      );
      return data.responseData;
    },
    onSuccess: (pledge) => {
      keys.renew();
      notifySuccess(
        `Pledge sent to ${pledge?.financier?.name ?? "the financier"} — you'll be notified when they decide.`,
        "Pledge sent",
      );
      invalidatePledgeCaches(queryClient);
    },
    // No onError toast: callers route SEC_ERR codes into the inline auth
    // gate and toast everything else themselves.
  });
};

export const useCancelPledge = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await collateralRoutes.cancelPledge(id);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess(
        "Pledge cancelled — the volume is available again.",
        "Pledge cancelled",
      );
      invalidatePledgeCaches(queryClient);
    },
    onError: (error) => notifyError(error, "Could not cancel pledge"),
  });
};
