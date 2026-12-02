"use client";

import { useQuery } from "@tanstack/react-query";

import { collateralRoutes } from "../../api";
import { Pledge, PledgeListParams } from "../../api/types/collateral";
import { Paginated } from "../../api/types/common";
import { useAuth } from "../../contexts/auth-context";

export const myPledgesKey = (params?: PledgeListParams) =>
  ["pledges", "mine", params ?? {}] as const;

/** One of the client's pledges, for a link that names it. A pledge that
 *  isn't theirs (404) fails fast rather than retrying. */
export const useMyPledge = (id: string | null | undefined) => {
  const { isAuthenticated } = useAuth();

  return useQuery<Pledge>({
    queryKey: ["pledges", "mine", "detail", id],
    queryFn: async () => {
      const { data } = await collateralRoutes.myPledge(id as string);
      return data.responseData;
    },
    enabled: isAuthenticated && Boolean(id),
    retry: false,
  });
};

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
