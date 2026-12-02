"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { receiptRoutes } from "../../api";
import { useAuth } from "../../contexts/auth-context";
import {
  NormalisedReceiptList,
  ReceiptListParams,
} from "../../api/types/receipts";

export const receiptsKey = (params?: ReceiptListParams) =>
  ["receipts", params ?? {}] as const;

export const useReceipts = (params?: ReceiptListParams) => {
  const { isAuthenticated } = useAuth();

  return useQuery<NormalisedReceiptList>({
    queryKey: receiptsKey(params),
    queryFn: async () => {
      const { data } = await receiptRoutes.list(params);
      const raw = data.responseData as
        | ReturnType<typeof Object>
        | unknown[]
        | undefined;

      if (Array.isArray(raw)) {
        return { items: raw };
      }
      const obj = (raw ?? {}) as {
        data?: unknown;
        items?: unknown;
        meta?: unknown;
        pagination?: unknown;
      };
      const items = Array.isArray(obj.data)
        ? (obj.data as NormalisedReceiptList["items"])
        : Array.isArray(obj.items)
        ? (obj.items as NormalisedReceiptList["items"])
        : [];
      const pagination = (obj.meta ??
        obj.pagination ??
        undefined) as NormalisedReceiptList["pagination"];
      return { items, pagination };
    },
    enabled: isAuthenticated,
    // A new page or search keeps the last results up while it loads.
    placeholderData: keepPreviousData,
  });
};
