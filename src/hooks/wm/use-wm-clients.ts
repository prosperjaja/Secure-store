"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import {
  WmClient,
  WmClientListParams,
  WmClientListResponse,
  WmClientListStats,
} from "../../api/types/wm";
import { ManagerListMeta } from "../../api/types/managers";
import { useAuth } from "../../contexts/auth-context";

export const wmClientsKey = (params?: WmClientListParams) =>
  ["wm", "clients", params ?? {}] as const;

interface NormalisedList {
  items: WmClient[];
  meta?: ManagerListMeta;
  stats?: WmClientListStats;
}

export const useWmClients = (params?: WmClientListParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<NormalisedList>({
    queryKey: wmClientsKey(params),
    queryFn: async () => {
      const { data } = await wmRoutes.listClients(params);
      const raw = data.responseData as
        | WmClientListResponse
        | WmClient[]
        | undefined;

      if (Array.isArray(raw)) return { items: raw };
      return {
        items: Array.isArray(raw?.data) ? raw!.data : [],
        meta: raw?.meta,
        stats: raw?.stats,
      };
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
};
