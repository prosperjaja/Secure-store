"use client";

import { useQuery } from "@tanstack/react-query";

import { managerRoutes } from "../../api";
import {
  ManagerClient,
  ManagerClientsParams,
  ManagerClientsResponse,
  ManagerListMeta,
} from "../../api/types/managers";
import { useAuth } from "../../contexts/auth-context";

export const managerClientsKey = (
  id?: string | null,
  params?: ManagerClientsParams
) => ["admin", "manager", id ?? "", "clients", params ?? {}] as const;

interface NormalisedList {
  items: ManagerClient[];
  meta?: ManagerListMeta;
}

export const useManagerClients = (
  id?: string | null,
  params?: ManagerClientsParams
) => {
  const { isAuthenticated } = useAuth();

  return useQuery<NormalisedList>({
    queryKey: managerClientsKey(id, params),
    queryFn: async () => {
      const { data } = await managerRoutes.clients(id as string, params);
      const raw = data.responseData as
        | ManagerClientsResponse
        | ManagerClient[]
        | undefined;

      if (Array.isArray(raw)) return { items: raw };
      return {
        items: Array.isArray(raw?.data) ? raw!.data : [],
        meta: raw?.meta,
      };
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 30_000,
  });
};
