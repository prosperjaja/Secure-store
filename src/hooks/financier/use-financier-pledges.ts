"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { financierRoutes } from "../../api";
import {
  AcceptPledgePayload,
  Pledge,
  PledgeListParams,
  RejectPledgePayload,
} from "../../api/types/collateral";
import { Paginated } from "../../api/types/common";
import { useAuth } from "../../contexts/auth-context";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { financierDashboardKey } from "./use-financier-dashboard";

export const financierPledgesKey = (params?: PledgeListParams) =>
  ["financier", "pledges", params ?? {}] as const;

export const useFinancierPledges = (
  params?: PledgeListParams,
  options?: { enabled?: boolean; refetchInterval?: number },
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<Paginated<Pledge>>({
    queryKey: financierPledgesKey(params),
    queryFn: async () => {
      const { data } = await financierRoutes.pledges(params);
      return data.responseData;
    },
    enabled: isAuthenticated && (options?.enabled ?? true),
    refetchInterval: options?.refetchInterval,
    placeholderData: keepPreviousData,
  });
};

/** One pledge, for a link that names it (a notification). */
export const useFinancierPledge = (id: string | null | undefined) => {
  const { isAuthenticated } = useAuth();

  return useQuery<Pledge>({
    queryKey: ["financier", "pledges", "detail", id],
    queryFn: async () => {
      const { data } = await financierRoutes.pledgeDetail(id as string);
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(id),
    retry: false,
  });
};

const invalidateCollateralCaches = (
  queryClient: ReturnType<typeof useQueryClient>,
) => {
  queryClient.invalidateQueries({ queryKey: ["financier", "pledges"] });
  queryClient.invalidateQueries({ queryKey: ["financier", "liens"] });
  queryClient.invalidateQueries({ queryKey: financierDashboardKey });
};

export const useAcceptPledge = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: AcceptPledgePayload & { id: string }) => {
      const { data } = await financierRoutes.acceptPledge(id, payload);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess(
        "Pledge accepted — a lien is now active on the pledged volume.",
        "Pledge accepted",
      );
      invalidateCollateralCaches(queryClient);
    },
    // No onError toast: OTP failures are routed back into the decision modal
    // by the caller (same pattern as loan/step4-review-confirm).
  });
};

export const useRejectPledge = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: RejectPledgePayload & { id: string }) => {
      const { data } = await financierRoutes.rejectPledge(id, payload);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess("Pledge rejected.", "Pledge updated");
      invalidateCollateralCaches(queryClient);
    },
    onError: (error) => notifyError(error, "Could not reject pledge"),
  });
};
