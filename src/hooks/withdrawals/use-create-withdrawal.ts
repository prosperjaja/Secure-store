"use client";

import { AxiosError } from "axios";
import { useMutation } from "@tanstack/react-query";

import { withdrawalRoutes, wmRoutes } from "../../api";
import { notifyError } from "../../lib/notifications";
import { CreateWithdrawalPayload } from "../../api/types/withdrawals";

/**
 * The backend returns a clean 400 with a "Configure one under Settings →
 * Storage Fees" message when the tenant admin hasn't published a storage
 * fee policy for the warehouse+commodity combo (or any fallback rung).
 * Promote that message to the toast title so the operator sees it without
 * having to expand the description.
 */
const isMissingStoragePolicy = (error: unknown): boolean => {
  if (!(error instanceof AxiosError)) return false;
  if (error.response?.status !== 400) return false;
  const raw =
    (error.response.data as { responseMessage?: string; message?: string })
      ?.responseMessage ??
    (error.response.data as { responseMessage?: string; message?: string })
      ?.message ??
    "";
  const msg = raw.toLowerCase();
  return msg.includes("storage fee") || msg.includes("policy");
};

/**
 * Create a withdrawal. When `onBehalfClientId` is provided we POST to the
 * manager on-behalf-of endpoint; otherwise the client-self endpoint.
 */
export const useCreateWithdrawal = (onBehalfClientId?: string) =>
  useMutation({
    mutationFn: async (payload: CreateWithdrawalPayload) => {
      const { data } = onBehalfClientId
        ? await wmRoutes.createClientWithdrawal(onBehalfClientId, payload)
        : await withdrawalRoutes.create(payload);
      return data.responseData;
    },
    onError: (error) => {
      const title = isMissingStoragePolicy(error)
        ? "Storage fee policy missing"
        : "Could not create withdrawal";
      notifyError(error, title);
    },
  });
