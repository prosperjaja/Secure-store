"use client";

import { useQuery } from "@tanstack/react-query";
import { loanRoutes, wmRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";
import {
  PledgeableReceipt,
  PledgeableReceiptsParams,
} from "../../api/types/loans";

export const pledgeableReceiptsKey = (commodity?: string) =>
  ["loans", "pledgeable-receipts", commodity ?? "all"] as const;
export const wmPledgeableReceiptsKey = (
  clientId: string,
  commodity?: string
) =>
  ["wm", "client", clientId, "pledgeable-receipts", commodity ?? "all"] as const;

/**
 * Pledgeable receipts. When `onBehalfClientId` is provided we fetch the
 * manager-scoped list for that client; otherwise the client-self list.
 */
export const usePledgeableReceipts = (
  params?: PledgeableReceiptsParams,
  onBehalfClientId?: string
) => {
  const { isAuthenticated } = useAuth();
  const onBehalf = Boolean(onBehalfClientId);

  return useQuery<PledgeableReceipt[]>({
    queryKey: onBehalf
      ? wmPledgeableReceiptsKey(onBehalfClientId as string, params?.commodity)
      : pledgeableReceiptsKey(params?.commodity),
    queryFn: async () => {
      const { data } = onBehalf
        ? await wmRoutes.clientPledgeableReceipts(
            onBehalfClientId as string,
            params
          )
        : await loanRoutes.pledgeableReceipts(params);
      return (data.responseData ?? []) as PledgeableReceipt[];
    },
    enabled: isAuthenticated,
  });
};
