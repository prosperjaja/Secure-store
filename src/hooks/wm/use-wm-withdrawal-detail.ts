"use client";

import { useQuery } from "@tanstack/react-query";

import { wmRoutes } from "../../api";
import {
  WmReceiptNode,
  WmWithdrawalDetail,
  WmWithdrawalDetailView,
} from "../../api/types/wm";
import { useAuth } from "../../contexts/auth-context";

export const wmWithdrawalDetailKey = (id?: string | null) =>
  ["wm", "withdrawal", id ?? ""] as const;

/**
 * The detail nests the receipt and client, sends `receiptLineage` as the
 * receipt's own detail rather than a list, and keeps the ledger events
 * inside `ledgerTrail`. Flatten it so the modal reads plain fields (FE-13).
 */
const normaliseDetail = (d: WmWithdrawalDetail): WmWithdrawalDetailView => {
  const receipt = d.receipt ?? null;
  const focus = d.receiptLineage ?? null;
  const prov = focus?.provenance;
  const path: WmReceiptNode[] = Array.isArray(prov)
    ? prov
    : prov?.pathToRoot ?? [];
  const clientName = [d.client?.firstName, d.client?.lastName]
    .filter(Boolean)
    .join(" ");

  return {
    ...d,
    receiptNumber: receipt?.receiptNumber ?? null,
    clientName: clientName || null,
    commodity: receipt?.commodity ?? null,
    unit: focus?.unit ?? null,
    grade: receipt?.grade ?? null,
    // Path nodes carry only the number and status. The last one is the
    // receipt itself, so it takes the commodity and quantity from the detail.
    lineage: focus
      ? path.map((n) =>
          n.id === focus.id
            ? {
                ...n,
                commodity: focus.commodity,
                quantity: focus.quantity,
                unit: focus.unit,
              }
            : n
        )
      : receipt
        ? [receipt]
        : [],
    ledger: d.ledgerTrail?.events ?? [],
  };
};

export const useWmWithdrawalDetail = (id?: string | null) => {
  const { isAuthenticated } = useAuth();

  return useQuery<WmWithdrawalDetailView>({
    queryKey: wmWithdrawalDetailKey(id),
    queryFn: async () => {
      const { data } = await wmRoutes.withdrawalDetail(id as string);
      return data.responseData
        ? normaliseDetail(data.responseData)
        : ({} as WmWithdrawalDetailView);
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 30_000,
  });
};
