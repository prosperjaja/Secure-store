"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { financierRoutes } from "../../api";
import {
  ApproveReleasePayload,
  RejectReleasePayload,
  ReleaseRequest,
  ReleaseRequestListParams,
} from "../../api/types/collateral";
import { Paginated } from "../../api/types/common";
import { useAuth } from "../../contexts/auth-context";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { financierDashboardKey } from "./use-financier-dashboard";

export const financierReleaseRequestsKey = (
  params?: ReleaseRequestListParams,
) => ["financier", "release-requests", params ?? {}] as const;

export const useFinancierReleaseRequests = (
  params?: ReleaseRequestListParams,
  options?: { enabled?: boolean; refetchInterval?: number },
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<Paginated<ReleaseRequest>>({
    queryKey: financierReleaseRequestsKey(params),
    queryFn: async () => {
      const { data } = await financierRoutes.releaseRequests(params);
      return data.responseData;
    },
    enabled: isAuthenticated && (options?.enabled ?? true),
    refetchInterval: options?.refetchInterval,
    placeholderData: keepPreviousData,
  });
};

/** One release request, for a link that names it (a notification). */
export const useFinancierReleaseRequest = (id: string | null | undefined) => {
  const { isAuthenticated } = useAuth();

  return useQuery<ReleaseRequest>({
    queryKey: ["financier", "release-requests", "detail", id],
    queryFn: async () => {
      const { data } = await financierRoutes.releaseRequestDetail(
        id as string,
      );
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(id),
    retry: false,
  });
};

const invalidateReleaseCaches = (
  queryClient: ReturnType<typeof useQueryClient>,
) => {
  queryClient.invalidateQueries({ queryKey: ["financier", "release-requests"] });
  queryClient.invalidateQueries({ queryKey: ["financier", "liens"] });
  queryClient.invalidateQueries({ queryKey: financierDashboardKey });
};

export const useApproveReleaseRequest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: ApproveReleasePayload & { id: string }) => {
      const { data } = await financierRoutes.approveReleaseRequest(id, payload);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess(
        "Release approved — the lien has been lifted on the requested volume.",
        "Release approved",
      );
      invalidateReleaseCaches(queryClient);
    },
    // No onError toast: OTP failures are routed back into the decision modal.
  });
};

export const useRejectReleaseRequest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: RejectReleasePayload & { id: string }) => {
      const { data } = await financierRoutes.rejectReleaseRequest(id, payload);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess("Release request rejected.", "Release request updated");
      invalidateReleaseCaches(queryClient);
    },
    onError: (error) => notifyError(error, "Could not reject release request"),
  });
};
