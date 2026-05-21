"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import {
  WmClientReceipt,
  WmClientReceiptsParams,
  WmClientReceiptsResponse,
} from "../../api/types/wm";
import { ManagerListMeta } from "../../api/types/managers";
import { useAuth } from "../../contexts/auth-context";

export const wmClientReceiptsKey = (
  id?: string | null,
  params?: WmClientReceiptsParams
) => ["wm", "client", id ?? "", "receipts", params ?? {}] as const;

interface NormalisedList {
  items: WmClientReceipt[];
  meta?: ManagerListMeta;
}

export const useWmClientReceipts = (
  id?: string | null,
  params?: WmClientReceiptsParams
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<NormalisedList>({
    queryKey: wmClientReceiptsKey(id, params),
    queryFn: async () => {
      const { data } = await wmRoutes.clientReceipts(id as string, params);
      const raw = data.responseData as
        | WmClientReceiptsResponse
        | WmClientReceipt[]
        | undefined;

      if (Array.isArray(raw)) return { items: raw };
      return {
        items: Array.isArray(raw?.data) ? raw!.data : [],
        meta: raw?.meta,
      };
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
};
