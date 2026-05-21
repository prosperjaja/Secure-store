"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import { WmReceiptDetail } from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmReceiptDetailKey = (id?: string | null) =>
  ["wm", "receipt", id ?? ""] as const;

export const useWmReceiptDetail = (id?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmReceiptDetail>({
    queryKey: wmReceiptDetailKey(id),
    queryFn: async () => {
      const { data } = await wmRoutes.receiptDetail(id as string);
      return data.responseData ?? ({} as WmReceiptDetail);
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 30_000,
  });
};
