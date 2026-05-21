"use client";

import { useQuery } from "@tanstack/react-query";

import { storageFeeRoutes } from "../../api";
import {
  StorageFeeListParams,
  StorageFeePolicy,
} from "../../api/types/storage-fees";
import { useAuth } from "../../contexts/auth-context";

export const storageFeesKey = (params?: StorageFeeListParams) =>
  ["admin", "storage-fees", params ?? {}] as const;

export const useStorageFeePolicies = (params?: StorageFeeListParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<StorageFeePolicy[]>({
    queryKey: storageFeesKey(params),
    queryFn: async () => {
      const { data } = await storageFeeRoutes.list(params);
      const raw = data.responseData as
        | StorageFeePolicy[]
        | { data?: StorageFeePolicy[]; items?: StorageFeePolicy[] }
        | undefined;

      if (Array.isArray(raw)) return raw;
      if (Array.isArray(raw?.data)) return raw!.data!;
      if (Array.isArray(raw?.items)) return raw!.items!;
      return [];
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
};
