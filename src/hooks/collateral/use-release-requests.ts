"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { collateralRoutes } from "../../api";
import {
  CreateReleaseRequestPayload,
  ReleaseRequest,
  ReleaseRequestListParams,
} from "../../api/types/collateral";
import { Paginated } from "../../api/types/common";
import { useAuth } from "../../contexts/auth-context";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { useIdempotencyKeys } from "../../lib/idempotency";

export const myReleaseRequestsKey = (params?: ReleaseRequestListParams) =>
  ["release-requests", "mine", params ?? {}] as const;

export const useMyReleaseRequests = (params?: ReleaseRequestListParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<Paginated<ReleaseRequest>>({
    queryKey: myReleaseRequestsKey(params),
    queryFn: async () => {
      const { data } = await collateralRoutes.myReleaseRequests(params);
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};

export const useCreateReleaseRequest = () => {
  const queryClient = useQueryClient();
  // A re-sent request (a dropped connection) isn't made twice.
  const keys = useIdempotencyKeys();

  return useMutation({
    mutationFn: async (payload: CreateReleaseRequestPayload) => {
      const { data } = await collateralRoutes.createReleaseRequest(
        payload,
        keys.keyFor(payload),
      );
      return data.responseData;
    },
    onSuccess: () => {
      keys.renew();
      notifySuccess(
        "Release request sent — your financier will review it.",
        "Release requested",
      );
      queryClient.invalidateQueries({ queryKey: ["release-requests"] });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
    },
    onError: (error) => notifyError(error, "Could not send release request"),
  });
};

export const useCancelReleaseRequest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await collateralRoutes.cancelReleaseRequest(id);
      return data.responseData;
    },
    onSuccess: () => {
      notifySuccess("Release request cancelled.", "Release request updated");
      queryClient.invalidateQueries({ queryKey: ["release-requests"] });
      queryClient.invalidateQueries({ queryKey: ["receipts"] });
    },
    onError: (error) => notifyError(error, "Could not cancel release request"),
  });
};
