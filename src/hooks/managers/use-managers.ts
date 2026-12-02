"use client";

import { useQuery } from "@tanstack/react-query";

import { managerRoutes } from "../../api";
import {
  Manager,
  ManagerListMeta,
  ManagerListParams,
  ManagerListResponse,
  ManagerListStats,
} from "../../api/types/managers";
import { useAuth } from "../../contexts/auth-context";

export const managersKey = (params?: ManagerListParams) =>
  ["admin", "managers", params ?? {}] as const;

interface NormalisedList {
  items: Manager[];
  meta?: ManagerListMeta;
  stats?: ManagerListStats;
}

export const useManagers = (
  params?: ManagerListParams,
  options?: { enabled?: boolean }
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<NormalisedList>({
    queryKey: managersKey(params),
    queryFn: async () => {
      const { data } = await managerRoutes.list(params);
      const raw = data.responseData as
        | ManagerListResponse
        | Manager[]
        | undefined;

      if (Array.isArray(raw)) {
        return { items: raw };
      }
      return {
        items: Array.isArray(raw?.data) ? raw!.data : [],
        meta: raw?.meta,
        stats: raw?.stats,
      };
    },
    enabled: isAuthenticated && (options?.enabled ?? true),
    staleTime: 30_000,
  });
};
