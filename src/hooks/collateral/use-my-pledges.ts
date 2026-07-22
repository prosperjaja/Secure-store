"use client";

import { useQuery } from "@tanstack/react-query";

import { collateralRoutes } from "../../api";
import { Pledge, PledgeListParams } from "../../api/types/collateral";
import { Paginated } from "../../api/types/common";
import { useAuth } from "../../contexts/auth-context";

export const myPledgesKey = (params?: PledgeListParams) =>
  ["pledges", "mine", params ?? {}] as const;

/** The client's own pledges across all receipts. */
export const useMyPledges = (params?: PledgeListParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<Paginated<Pledge>>({
    queryKey: myPledgesKey(params),
    queryFn: async () => {
      const { data } = await collateralRoutes.myPledges(params);
      return data.responseData;
    },
    enabled: isAuthenticated,
  });
};
