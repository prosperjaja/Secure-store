"use client";

import { useQuery } from "@tanstack/react-query";

import { withdrawalRoutes } from "../../api";
import { WithdrawalDetail } from "../../api/types/withdrawals";
import { useAuth } from "../../contexts/auth-context";

export const withdrawalDetailKey = (id: string | null | undefined) =>
  ["withdrawals", id ?? null, "detail"] as const;

/**
 * One withdrawal with its payment record, actors and where to pay
 * (`GET /withdrawals/:id`). Scoped on the backend like the fee quote: the
 * client, their warehouse's managers and the tenant admins.
 */
export const useWithdrawalDetail = (
  id: string | null | undefined,
  enabled = true
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<WithdrawalDetail>({
    queryKey: withdrawalDetailKey(id),
    queryFn: async () => {
      const { data } = await withdrawalRoutes.detail(id!);
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(id) && enabled,
    staleTime: 30_000,
  });
};
